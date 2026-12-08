import { AfterAll, BeforeAll, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { CitasResolver } from '../../../dist/serviciosiiipp/atencion/citas.resolver.js';
import { AtencionResolver } from '../../../dist/serviciosiiipp/atencion/atencion.resolver.js';
import { ServicioPersonalResolver } from '../../../dist/serviciosiiipp/servicio_personal/servicio_personal.resolver.js';
import { EstadoResolver } from '../../../dist/seguridad/estado/estado.resolver.js';
import { REQUIRED_ROLES_KEY } from '../../../dist/seguridad/auth/graphql-auth.decorator.js';
import { hasRequiredRole } from '../../../dist/seguridad/auth/graphql-roles.guard.js';
import { validarCi } from '../../../dist/seguridad/persona/carnet.js';
import { errorDatoPersona } from '../../../dist/seguridad/persona/validacion-alta.js';

let client;
let projectDb;

BeforeAll(async function () {
  if (process.env.DATABASE_URL || process.env.DATABASE_URL_DIRECT) {
    throw new Error('BDD bloqueado: no se permite DATABASE_URL ni DATABASE_URL_DIRECT; use la configuración local DB_*');
  }
  const envPath = path.resolve('.env');
  const envText = fs.readFileSync(envPath, 'utf8');
  const config = Object.fromEntries(envText.split(/\r?\n/u).flatMap((line) => {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/u);
    return match ? [[match[1], match[2].trim().replace(/^['"]|['"]$/gu, '')]] : [];
  }));
  const dbHost = config.DB_HOST;
  projectDb = config.DB_NAME;
  if (!['localhost', '127.0.0.1', '::1'].includes(dbHost)) throw new Error('BDD solo admite DB_HOST loopback');
  const compose = fs.readFileSync(path.resolve('../docker-compose.yml'), 'utf8');
  const composeDb = compose.match(/^\s+POSTGRES_DB:\s*(\S+)\s*$/mu)?.[1];
  if (!projectDb || projectDb !== composeDb) throw new Error('La base DB_NAME no coincide con la base local de docker-compose.yml');
  client = new pg.Client({
    host: '127.0.0.1', port: Number(config.DB_PORT || 5432), user: config.DB_USERNAME,
    password: config.DB_PASSWORD, database: projectDb,
    ssl: config.DB_SSL === 'true' ? { rejectUnauthorized: true } : false,
  });
  await client.connect();
  const check = await client.query("SELECT current_database() AS db, to_regclass('seguridad.estado') IS NOT NULL AS state_catalog");
  assert.equal(check.rows[0].db, projectDb);
  assert.equal(check.rows[0].state_catalog, true);
});

AfterAll(async function () { if (client) await client.end(); });

Given('que el destino es la base PostgreSQL local de desarrollo', function () {
  assert.ok(client, 'la conexión local debe estar abierta');
});

When('evalúo {string}', function (flujo) { this.flujo = flujo; });

Then('la regla del flujo se cumple y el dato ficticio permanece como dato', async function () {
  const value = `IIIPP-BDD-${this.flujo}-' OR 1=1 --`;
  const echo = await client.query('SELECT $1::text AS dato', [value]);
  assert.equal(echo.rows[0].dato, value);

  const methodRoles = (target, method) => Reflect.getMetadata(REQUIRED_ROLES_KEY, target.prototype[method]);
  switch (this.flujo) {
    case 'verificar_ci':
      assert.equal(validarCi('0012345'), '0012345');
      assert.throws(() => validarCi('12A45'));
      break;
    case 'registro':
      assert.match(errorDatoPersona('nombres', ''), /obligatorio/u);
      assert.equal(errorDatoPersona('correo_personal', 'persona@example.test'), undefined);
      break;
    case 'reserva_comprobante':
      assert.deepEqual(methodRoles(CitasResolver, 'registrarPagoManual'), ['administrador']);
      assert.equal(await client.query("SELECT to_regclass('serviciosiiipp.reserva') IS NOT NULL AS exists").then(r => r.rows[0].exists), true);
      break;
    case 'cambio_estado':
      assert.deepEqual(methodRoles(CitasResolver, 'cambiarEstadoGestion'), ['administrador']);
      assert.deepEqual(methodRoles(CitasResolver, 'registrarPagoManual'), ['administrador']);
      break;
    case 'agenda_responsable': {
      const roles = methodRoles(AtencionResolver, 'agendaSemanal');
      assert.ok(roles.includes('responsable'));
      assert.ok(!roles.includes('secretaria'));
      break;
    }
    case 'asignacion_practicante':
      assert.deepEqual(methodRoles(AtencionResolver, 'asignarExpedientePracticante'), ['responsable']);
      assert.deepEqual(methodRoles(AtencionResolver, 'practicantesDisponiblesParaExpediente'), ['responsable']);
      break;
    case 'sesion':
      assert.deepEqual(methodRoles(AtencionResolver, 'createSesion'), ['responsable', 'practicante']);
      break;
    case 'cierre':
      assert.deepEqual(methodRoles(AtencionResolver, 'cerrarExpediente'), ['responsable']);
      break;
    case 'responsable_servicio':
      assert.deepEqual(methodRoles(ServicioPersonalResolver, 'responsablesDisponibles'), ['administrador', 'coordinador']);
      assert.deepEqual(methodRoles(ServicioPersonalResolver, 'finalizarServicioPersonal'), ['administrador', 'coordinador']);
      break;
    case 'minimo_privilegio':
      assert.equal(hasRequiredRole(['secretaria'], ['administrador']), false);
      assert.equal(hasRequiredRole(['responsable'], ['administrador']), false);
      assert.equal(hasRequiredRole(['Administrador'], ['administrador']), true);
      assert.deepEqual(Reflect.getMetadata(REQUIRED_ROLES_KEY, EstadoResolver), ['administrador']);
      break;
    case 'rechazo_inyeccion':
      assert.equal(echo.rows[0].dato, value);
      assert.equal(await client.query("SELECT to_regclass('public.parametro') IS NOT NULL AS exists").then(r => r.rows[0].exists), true);
      break;
    default:
      throw new Error(`Flujo BDD desconocido: ${this.flujo}`);
  }
});
