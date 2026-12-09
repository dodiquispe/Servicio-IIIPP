import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { SignJWT } from 'jose';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { NotificacionesService } from '../src/seguridad/notificaciones/notificaciones.service.js';

describe('E9 · bandeja autenticada y asignación de recursos', () => {
  let app: INestApplication;
  let db: DataSource;
  let admin: string;
  let other: string;
  let otherRoleLink: string;
  let adminToken: string;
  let otherToken: string;
  const sessions: string[] = [];
  const resourceId = randomUUID();

  /**
   * Emite un token temporal y registra su sesión en la base local de pruebas.
   * @param id Entrada con el usuario de prueba.
   * @param role Entrada con su rol de prueba.
   * @returns Salida con el token para las llamadas HTTP.
   */
  async function issueTestToken(id: string, role: string): Promise<string> {
    const sessionId = randomUUID();
    sessions.push(sessionId);
    await db.query(
      "INSERT INTO seguridad.sys_token(id,id_usuario,vence_en) VALUES ($1,$2,now() + interval '5 minutes')",
      [sessionId, id],
    );
    return new SignJWT({ roles: [role] })
      .setProtectedHeader({ alg: 'HS256' }).setSubject(id).setJti(sessionId)
      .setIssuedAt().setExpirationTime('5m')
      .sign(new TextEncoder().encode(process.env.JWT_SECRET));
  }

  /**
   * Ejecuta GraphQL por HTTP con el token de un caso de prueba.
   * @param token Entrada con la sesión.
   * @param query Entrada con la operación GraphQL.
   * @param variables Entrada con las variables opcionales.
   * @returns Salida con el cuerpo GraphQL.
   */
  async function graphql(token: string, query: string, variables?: Record<string, unknown>) {
    const response = await request(app.getHttpServer()).post('/graphql')
      .set('Authorization', `Bearer ${token}`).send({ query, variables });
    expect(response.status).toBe(200);
    return response.body;
  }

  beforeAll(async () => {
    if (process.env.DATABASE_URL || process.env.DATABASE_URL_DIRECT ||
        !['127.0.0.1', 'localhost', '::1'].includes(process.env.DB_HOST ?? '')) {
      throw new Error('La prueba E9 requiere una instancia PostgreSQL local separada');
    }
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    await app.init();
    db = app.get(getDataSourceToken('services'));
    const [known] = await db.query("SELECT id, id_persona FROM seguridad.usuario WHERE nombre_usuario = 'fixture.e9'");
    admin = known.id;
    other = randomUUID();
    await db.query(
      "INSERT INTO seguridad.usuario(id,nombre_usuario,id_persona,contrasena,id_estado) VALUES ($1,$1,$2,'fixture',1)",
      [other, known.id_persona],
    );
    otherRoleLink = randomUUID();
    await db.query(
      "INSERT INTO seguridad.usuario_rol(id,id_usuario,id_rol,id_estado) SELECT $1,$2,id,1 FROM seguridad.rol WHERE lower(descripcion) = 'practicante' AND id_estado = 1",
      [otherRoleLink, other],
    );
    await db.query('INSERT INTO seguridad.recurso(id,title,icon,id_estado,is_menu) VALUES ($1,$2,$3,1,true)',
      [resourceId, `Prueba E9 ${resourceId}`, 'mdi-lock']);
    adminToken = await issueTestToken(admin, 'administrador');
    otherToken = await issueTestToken(other, 'practicante');
  }, 30_000);

  afterAll(async () => {
    if (db?.isInitialized && admin) {
      await db.query('DELETE FROM seguridad.notificacion WHERE id_usuario = $1 AND clave_origen = $2', [admin, resourceId]);
      await db.query('DELETE FROM seguridad.rol_recurso WHERE id_recurso = $1', [resourceId]);
      await db.query('DELETE FROM seguridad.recurso WHERE id = $1', [resourceId]);
      await db.query('DELETE FROM seguridad.sys_token WHERE id = ANY($1::varchar[])', [sessions]);
      await db.query('DELETE FROM seguridad.usuario_rol WHERE id = $1', [otherRoleLink]);
      await db.query('DELETE FROM seguridad.usuario WHERE id = $1', [other]);
    }
    await app?.close();
  });

  it('deduplica por origen y aísla consulta y lectura de otra cuenta', async () => {
    const service = app.get(NotificacionesService);
    const data = { claveOrigen: resourceId, titulo: 'Caso asignado', mensaje: 'E9 · Servicio · 2027-02-01', enlace: '/agenda/practicante' };
    await Promise.all([
      service.notificar('caso_asignado', [admin, admin], data),
      service.notificar('caso_asignado', [admin], data),
    ]);
    const list = 'query { misNotificaciones { total items { id titulo } } contarNoLeidas }';
    const own = await graphql(adminToken, list);
    expect(own.errors).toBeUndefined();
    expect(own.data.misNotificaciones.total).toBe(1);
    expect(own.data.contarNoLeidas).toBe(1);
    expect((await graphql(otherToken, list)).data.misNotificaciones.total).toBe(0);
    const variables = { id: own.data.misNotificaciones.items[0].id };
    const mark = 'mutation ($id: String!) { marcarLeida(id: $id) }';
    expect((await graphql(otherToken, mark, variables)).errors[0].message).toBe('No se encontró la notificación');
    expect((await graphql(adminToken, mark, variables)).data.marcarLeida).toBe(true);
    expect((await graphql(adminToken, list)).data.contarNoLeidas).toBe(0);
  });

  it('asigna un recurso nuevo a los cinco roles por API y rechaza pares duplicados', async () => {
    const roles: Array<{ id: string; descripcion: string }> = await db.query(
      'SELECT id, descripcion FROM seguridad.rol WHERE id_estado = 1 AND id_sec BETWEEN 1 AND 5 ORDER BY id_sec',
    );
    expect(roles.length).toBe(5);
    const mutation = 'mutation ($input: CreateRolRecursoInput!) { createRolRecurso(createRolRecursoInput: $input) { id id_rol id_recurso } }';
    for (const role of roles) {
      const variables = { input: { id_rol: role.id, id_recurso: resourceId } };
      const created = await graphql(adminToken, mutation, variables);
      expect(created.errors, role.descripcion).toBeUndefined();
      expect(created.data.createRolRecurso).toMatchObject(variables.input);
      const duplicate = await graphql(adminToken, mutation, variables);
      expect(duplicate.errors[0].message).toContain('ya está relacionado');
      const menu = 'query { miMenu { id } }';
      const practitioner = role.descripcion.toLowerCase() === 'practicante';
      if (practitioner) expect((await graphql(otherToken, menu)).data.miMenu).toContainEqual({ id: resourceId });
      const id = created.data.createRolRecurso.id;
      const removed = await graphql(adminToken, 'mutation ($id: String!) { removeRolRecurso(id: $id) { id id_estado } }', { id });
      expect(removed.data.removeRolRecurso).toEqual({ id, id_estado: 3 });
      if (practitioner) expect((await graphql(otherToken, menu)).data.miMenu).not.toContainEqual({ id: resourceId });
      const restored = await graphql(adminToken, mutation, variables);
      expect(restored.data.createRolRecurso.id).toBe(id);
    }
  });
});
