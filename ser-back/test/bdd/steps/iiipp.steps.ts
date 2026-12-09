import { AfterAll, BeforeAll, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { CitasResolver } from '../../../dist/serviciosiiipp/atencion/citas.resolver.js';
import { AtencionResolver } from '../../../dist/serviciosiiipp/atencion/atencion.resolver.js';
import { ServicioPersonalResolver } from '../../../dist/serviciosiiipp/servicio_personal/servicio_personal.resolver.js';
import { EstadoResolver } from '../../../dist/seguridad/estado/estado.resolver.js';
import { REQUIRED_ROLES_KEY } from '../../../dist/seguridad/auth/graphql-auth.decorator.js';
import { hasRequiredRole } from '../../../dist/seguridad/auth/graphql-roles.guard.js';
import { validarCi } from '../../../dist/seguridad/persona/carnet.js';
import { errorDatoPersona } from '../../../dist/seguridad/persona/validacion-alta.js';
import { estaEnPeriodoAtencion } from '../../../dist/serviciosiiipp/atencion/periodo-atencion.js';
import { boliviaHoliday } from '../../../dist/serviciosiiipp/atencion/bolivia-holidays.js';
import { NotificacionesService } from '../../../dist/seguridad/notificaciones/notificaciones.service.js';
import { RolRecursoResolver } from '../../../dist/seguridad/rol_recurso/rol_recurso.resolver.js';
import { RolRecursoService } from '../../../dist/seguridad/rol_recurso/rol_recurso.service.js';
import { RolRecurso } from '../../../dist/seguridad/rol_recurso/entities/rol_recurso.entity.js';
import datosLocales from '../../../dist/database/data-source.js';

let client;
let projectDb;

BeforeAll(async function () {
  if (process.env.DATABASE_URL || process.env.DATABASE_URL_DIRECT) {
    throw new Error('BDD bloqueado: no se permite DATABASE_URL ni DATABASE_URL_DIRECT; use la configuración local DB_*');
  }
  const config = process.env;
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

When('registro dos veces el aviso ficticio {string} para un destinatario', async function (evento) {
  const { rows: users } = await client.query('SELECT id FROM seguridad.usuario WHERE id_estado = 1 ORDER BY id LIMIT 2');
  assert.equal(users.length, 2, 'La base local necesita dos cuentas de prueba activas');
  const [recipient, other] = users;
  const key = randomUUID();
  const manager = { query: async (sql, parameters) => (await client.query(sql, parameters)).rows };
  const service = new NotificacionesService({ manager });
  await client.query('BEGIN');
  try {
    const data = { claveOrigen: key, titulo: 'Aviso de prueba', mensaje: 'E9 · Servicio · 2027-02-01', enlace: '/agenda/practicante' };
    await service.notificar(evento, [recipient.id], data);
    await service.notificar(evento, [recipient.id], data);
    this.destinatarioAviso = recipient.id;
    this.otroUsuario = other.id;
    this.avisos = (await client.query('SELECT id_usuario FROM seguridad.notificacion WHERE clave_origen = $1 AND evento = $2', [key, evento])).rows;
  } finally {
    await client.query('ROLLBACK');
  }
});

Then('el destinatario conserva un solo aviso y la otra cuenta queda excluida', function () {
  assert.notEqual(this.destinatarioAviso, this.otroUsuario);
  assert.deepEqual(this.avisos, [{ id_usuario: this.destinatarioAviso }]);
});

Then('se puede asignar un recurso ficticio a un Practicante sin duplicar el permiso', async function () {
  assert.deepEqual(Reflect.getMetadata(REQUIRED_ROLES_KEY, RolRecursoResolver), ['administrador']);
  await datosLocales.initialize();
  const runner = datosLocales.createQueryRunner();
  try {
    await runner.startTransaction();
    const [role] = await runner.query("SELECT id FROM seguridad.rol WHERE lower(descripcion) = 'practicante' AND id_estado = 1");
    const id = randomUUID();
    await runner.query('INSERT INTO seguridad.recurso (id,title,icon,id_estado) VALUES ($1,$2,$3,1)', [id, 'BDD E9', 'mdi-lock']);
    const service = new RolRecursoService(runner.manager.getRepository(RolRecurso), {});
    const input = { id_rol: role.id, id_recurso: id };
    const row = await service.create(input);
    assert.equal(row.id_rol, role.id);
    await assert.rejects(service.create(input), /ya está relacionado/);
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
    await datosLocales.destroy();
  }
});

When('verifico el día {string} con el periodo configurado', async function (fecha) {
  const { rows } = await client.query(
    "SELECT tipo, valor FROM public.parametro WHERE id_estado = 1 AND tipo IN ('periodo_atencion_inicio', 'periodo_atencion_fin')",
  );
  const valores = new Map(rows.map((row) => [row.tipo, row.valor]));
  this.periodoAbierto = estaEnPeriodoAtencion(fecha, {
    inicio: valores.get('periodo_atencion_inicio'),
    fin: valores.get('periodo_atencion_fin'),
  });
});

Then('la disponibilidad anual es {string}', function (resultado) {
  assert.equal(this.periodoAbierto, resultado === 'abierta');
});

Then('el día {string} coincide con el feriado {string}', function (fecha, nombre) {
  assert.ok(boliviaHoliday(fecha)?.includes(nombre));
});

Then('un tipo de atención inactivo queda disponible como referencia histórica', async function () {
  await client.query('BEGIN');
  try {
    const { rows } = await client.query(
      "INSERT INTO public.parametro (tipo, valor, id_estado) VALUES ('tipo_atencion', 'BDD E9', 1) RETURNING id",
    );
    const id = rows[0].id;
    await client.query('UPDATE public.parametro SET id_estado = 2 WHERE id = $1', [id]);
    const result = await client.query("SELECT id_estado FROM public.parametro WHERE id = $1 AND tipo = 'tipo_atencion'", [id]);
    assert.equal(result.rows[0].id_estado, 2);
  } finally {
    await client.query('ROLLBACK');
  }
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
