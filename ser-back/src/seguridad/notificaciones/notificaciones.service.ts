import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { GraphQLError } from 'graphql';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import type { PaginaNotificaciones } from './notificaciones.model.js';

interface DatosNotificacion {
  claveOrigen: string;
  titulo: string;
  mensaje: string;
  enlace: string;
  actorId?: string;
}

@Injectable()
export class NotificacionesService {
  constructor(@InjectDataSource('services') private readonly dataSource: DataSource) {}

  /**
   * Evalúa recordatorios del usuario en La Paz y aplica la retención de su bandeja.
   * @param actorId Entrada con el usuario autenticado.
   * @returns Salida después de registrar los recordatorios y retirar los vencidos.
   */
  private async actualizarBandeja(actorId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const [settings] = await manager.query(
        `SELECT
           max(CASE WHEN tipo = 'notificacion_recordatorio_horas' AND valor ~ '^[0-9]{1,4}$'
                    THEN valor::int END) AS horas,
           max(CASE WHEN tipo = 'notificacion_retencion_dias' AND valor ~ '^[0-9]{1,4}$'
                    THEN valor::int END) AS dias
         FROM public.parametro WHERE id_estado = 1`,
      );
      if (settings.horas > 0) {
        const rows: Array<{ id: string; dia: string; codigo: string; servicio: string; fecha: string; hora: string }> =
          await manager.query(
            `SELECT DISTINCT ON (c.id_expediente) c.id_expediente AS id, e.codigo_caso AS codigo, s.servicio,
              to_char(c.fecha, 'YYYY-MM-DD') AS fecha, to_char(c.hora_fin, 'HH24:MI') AS hora,
              to_char(now() AT TIME ZONE 'America/La_Paz', 'YYYY-MM-DD') AS dia
             FROM serviciosiiipp.cita c
             JOIN seguridad.estado es ON es.id = c.id_estado AND es.tipo = 'ESTADO_CITA' AND es.codigo = 'ASISTIO'
             JOIN serviciosiiipp.expediente e ON e.id = c.id_expediente
             JOIN serviciosiiipp.servicio s ON s.id = c.id_servicio
             WHERE e.deleted_at IS NULL
               AND COALESCE(c.id_practicante, c.id_responsable) = $1
               AND (c.fecha + c.hora_fin) AT TIME ZONE 'America/La_Paz' <= now() - make_interval(hours => $2)
               AND NOT EXISTS (SELECT 1 FROM serviciosiiipp.sesion se
                               WHERE se.id_reserva = c.id_reserva)
             ORDER BY c.id_expediente, c.fecha DESC, c.hora_fin DESC, c.id`,
            [actorId, settings.horas],
          );
        for (const row of rows) {
          await this.notificar('sesion_sin_registrar', [actorId], {
            claveOrigen: `${row.id}:${row.dia}`, titulo: 'Sesión sin registrar',
            mensaje: `${row.codigo} · ${row.servicio} · ${row.fecha} ${row.hora}`,
            enlace: `/pacientes/${encodeURIComponent(row.id)}/historial`,
          }, manager);
        }
      }
      if (settings.dias > 0) {
        await manager.query(
          `UPDATE seguridad.notificacion SET id_estado = 3, _deleted_at = now(), _user_deleted = $1
           WHERE id_usuario = $1 AND id_estado = 1 AND fecha < now() - make_interval(days => $2)`,
          [actorId, settings.dias],
        );
      }
    });
  }

  /**
   * Busca usuarios con una asignación activa al rol indicado.
   * @param rol Entrada con el nombre del rol.
   * @param manager Entrada con la transacción de consulta.
   * @returns Salida con los identificadores de los destinatarios.
   */
  async obtenerUsuariosPorRol(rol: string, manager: EntityManager = this.dataSource.manager): Promise<string[]> {
    const rows: Array<{ id: string }> = await manager.query(
      `SELECT DISTINCT ur.id_usuario AS id FROM seguridad.usuario_rol ur
       JOIN seguridad.rol r ON r.id = ur.id_rol AND r.id_estado = 1
       JOIN seguridad.usuario u ON u.id = ur.id_usuario AND u.id_estado = 1
       WHERE ur.id_estado = 1 AND lower(btrim(r.descripcion)) = $1`,
      [rol],
    );
    return rows.map((row) => row.id);
  }

  /**
   * Registra una notificación por destinatario activo y clave de origen.
   * @param evento Entrada con el evento de negocio.
   * @param destinatarios Entrada calculada en el servidor.
   * @param datos Entrada con el texto, enlace interno y clave de deduplicación.
   * @param manager Entrada opcional con la transacción del evento.
   * @returns Salida al terminar la inserción idempotente.
   * @throws El enlace debe ser una ruta interna.
   */
  async notificar(evento: string, destinatarios: string[], datos: DatosNotificacion, manager: EntityManager = this.dataSource.manager): Promise<void> {
    if (!destinatarios.length) return;
    if (!/^\/(?![\/\\])/.test(datos.enlace) || /[\\\r\n]/.test(datos.enlace)) {
      throw new BadRequestException('El enlace debe ser una ruta interna');
    }
    const ids = [...new Set(destinatarios)];
    await manager.query(
      `INSERT INTO seguridad.notificacion
        (id, id_usuario, evento, clave_origen, titulo, mensaje, enlace, _user_created, _created_at)
       SELECT origen.id, u.id, $3, $4, $5, $6, $7, $8, now()
       FROM unnest($1::uuid[], $2::varchar[]) AS origen(id, usuario)
       JOIN seguridad.usuario u ON u.id = origen.usuario AND u.id_estado = 1
       ON CONFLICT (id_usuario, evento, clave_origen) DO NOTHING`,
      [ids.map(() => randomUUID()), ids, evento, datos.claveOrigen, datos.titulo, datos.mensaje, datos.enlace, datos.actorId ?? null],
    );
  }

  /**
   * Pagina las notificaciones del usuario autenticado.
   * @param actorId Entrada con el usuario del token.
   * @param pagina Entrada con página a partir de uno.
   * @param limite Entrada entre uno y cien.
   * @returns Salida con las notificaciones y el total del usuario.
   * @throws pagina debe ser mayor o igual a 1 o limite debe estar entre 1 y 100.
   */
  async listar(actorId: string, pagina: number, limite: number): Promise<PaginaNotificaciones> {
    if (pagina < 1) throw new BadRequestException('pagina debe ser mayor o igual a 1');
    if (limite < 1 || limite > 100) throw new BadRequestException('limite debe estar entre 1 y 100');
    await this.actualizarBandeja(actorId);
    const [items, [{ total, noLeidas, pacientesNuevos }]] = await Promise.all([
      this.dataSource.query(
        `SELECT id, evento, titulo, mensaje, enlace, fecha, leida_en AS "leidaEn"
         FROM seguridad.notificacion WHERE id_usuario = $1 AND id_estado = 1
         ORDER BY fecha DESC, id DESC LIMIT $2 OFFSET $3`,
        [actorId, limite, (pagina - 1) * limite],
      ),
      this.dataSource.query(
        `SELECT count(*)::int AS total,
                count(*) FILTER (WHERE leida_en IS NULL)::int AS "noLeidas",
                count(*) FILTER (WHERE leida_en IS NULL AND evento IN ('cita_agendada', 'caso_derivado'))::int AS "pacientesNuevos"
         FROM seguridad.notificacion WHERE id_usuario = $1 AND id_estado = 1`,
        [actorId],
      ),
    ]);
    return { items, total, noLeidas, pacientesNuevos };
  }

  /**
   * Obtiene el número de no leídas del usuario del token.
   * @param actorId Entrada con el usuario autenticado.
   * @returns Salida con su contador.
   */
  async contarNoLeidas(actorId: string): Promise<number> {
    const [{ total }] = await this.dataSource.query(
      'SELECT count(*)::int AS total FROM seguridad.notificacion WHERE id_usuario = $1 AND id_estado = 1 AND leida_en IS NULL',
      [actorId],
    );
    return total;
  }

  /**
   * Marca una notificación propia de forma idempotente.
   * @param actorId Entrada con el usuario del token.
   * @param id Entrada con el identificador de notificación.
   * @returns Salida verdadera cuando la notificación pertenece al actor.
   * @throws id debe ser un UUID válido o No se encontró la notificación.
   */
  async marcarLeida(actorId: string, id: string): Promise<boolean> {
    if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) {
      throw new BadRequestException('id debe ser un UUID válido');
    }
    const [rows] = await this.dataSource.query(
      `UPDATE seguridad.notificacion
       SET leida_en = COALESCE(leida_en, now()),
           _user_updated = CASE WHEN leida_en IS NULL THEN $1 ELSE _user_updated END,
           _updated_at = CASE WHEN leida_en IS NULL THEN now() ELSE _updated_at END
       WHERE id_usuario = $1 AND id = $2 AND id_estado = 1 RETURNING id`,
      [actorId, id],
    );
    if (!rows.length) throw new GraphQLError('No se encontró la notificación', { extensions: { code: 'NOT_FOUND' } });
    return true;
  }

  /**
   * Marca todas las notificaciones abiertas del usuario.
   * @param actorId Entrada con el usuario del token.
   * @returns Salida con el número de filas que pasaron a leídas.
   */
  async marcarTodasLeidas(actorId: string): Promise<number> {
    const [, count] = await this.dataSource.query(
      `UPDATE seguridad.notificacion SET leida_en = now(), _user_updated = $1, _updated_at = now()
       WHERE id_usuario = $1 AND id_estado = 1 AND leida_en IS NULL`,
      [actorId],
    );
    return count;
  }
}
