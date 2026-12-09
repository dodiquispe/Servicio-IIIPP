import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Notificaciones1796774400001 implements MigrationInterface {
  /**
   * Crea el almacenamiento de notificaciones y sus índices, de forma idempotente.
   * @param runner Entrada de ejecución SQL de TypeORM.
   * @returns Salida al terminar la creación.
   * @throws Propaga errores de PostgreSQL al aplicar el esquema.
   */
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE IF NOT EXISTS seguridad.notificacion (
        id uuid PRIMARY KEY,
        id_usuario varchar(50) NOT NULL REFERENCES seguridad.usuario(id),
        evento varchar(60) NOT NULL,
        clave_origen varchar(200) NOT NULL,
        titulo varchar(160) NOT NULL,
        mensaje varchar(300) NOT NULL,
        enlace varchar(300) NOT NULL CHECK (enlace LIKE '/%' AND enlace NOT LIKE '//%'),
        leida_en timestamptz,
        fecha timestamptz NOT NULL DEFAULT now(),
        id_estado integer NOT NULL DEFAULT 1,
        _user_created varchar(50),
        _user_updated varchar(50),
        _user_deleted varchar(50),
        _created_at timestamp,
        _updated_at timestamp,
        _deleted_at timestamp,
        CONSTRAINT uq_notificacion_origen UNIQUE (id_usuario, evento, clave_origen)
      );
      CREATE INDEX IF NOT EXISTS ix_notificacion_bandeja
        ON seguridad.notificacion (id_usuario, fecha DESC, id DESC) WHERE id_estado = 1;
      CREATE INDEX IF NOT EXISTS ix_notificacion_no_leida
        ON seguridad.notificacion (id_usuario) WHERE id_estado = 1 AND leida_en IS NULL;
      INSERT INTO public.parametro (tipo, valor, id_estado)
      SELECT d.tipo, d.valor, 1 FROM (VALUES
        ('periodo_atencion_inicio', '02-01'),
        ('periodo_atencion_fin', '12-15'),
        ('notificacion_recordatorio_horas', '24'),
        ('notificacion_retencion_dias', '90')
      ) AS d(tipo, valor)
      WHERE NOT EXISTS (SELECT 1 FROM public.parametro p WHERE lower(btrim(p.tipo)) = d.tipo);
      UPDATE serviciosiiipp.reserva r SET id_estado = e.id
      FROM seguridad.estado e
      WHERE r.id_estado IS NULL AND (
        (upper(btrim(r.estado_reserva::text)) = 'EXPIRADA' AND e.codigo = 'EXPIRADA')
        OR (r.estado_reserva::text = 'No asistió' AND r.estado_pago::text = 'Pagado' AND e.codigo = 'PAGADA'
          AND EXISTS (
            SELECT 1 FROM serviciosiiipp.cita c JOIN seguridad.estado ce ON ce.id = c.id_estado
            WHERE c.id_reserva = r.id AND ce.tipo = 'ESTADO_CITA'
              AND COALESCE(ce.codigo, upper(btrim(ce.descripcion))) = 'NO_ASISTIO'
          ))
      ) AND e.tipo = 'ESTADO_RESERVA';
    `);
  }

  /**
   * Protege el historial de notificaciones durante una reversión.
   * @returns Salida interrumpida.
   * @throws La reversión eliminaría el historial de notificaciones.
   */
  async down(): Promise<void> {
    throw new Error('La reversión eliminaría el historial de notificaciones');
  }
}
