import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Routes future appointments to the service's current responsible in agenda views. */
export class AgendaResponsableVigente1796774400000 implements MigrationInterface {
  name = 'AgendaResponsableVigente1796774400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE OR REPLACE VIEW serviciosiiipp.v_agenda_semanal AS
      SELECT
        'reserva:' || r.id::text AS id, 'CITA'::text AS tipo_evento,
        r.fecha, r.hora_inicio, r.hora_fin,
        COALESCE(c.id_practicante, responsible.id_usuario, c.id_responsable, r.id_profesional)::varchar(50) AS id_profesional,
        concat_ws(' ', professional_person.nombres, professional_person.primer_apellido, professional_person.segundo_apellido) AS profesional,
        COALESCE(responsible.id_usuario, c.id_responsable, case_file.id_responsable)::varchar(50) AS id_responsable,
        COALESCE(NULLIF(concat_ws(' ', owner_person.nombres, owner_person.primer_apellido, owner_person.segundo_apellido), ''), responsible.nombre) AS responsable,
        r.id_servicio, service.servicio AS servicio, case_file.codigo_caso,
        concat_ws(' ', patient.nombres, patient.primer_apellido, patient.segundo_apellido) AS paciente,
        COALESCE(cstate.descripcion, r.estado_reserva::text)::text AS estado,
        c.motivo AS motivo
      FROM serviciosiiipp.reserva r
      JOIN serviciosiiipp.expediente case_file ON case_file.id = r.id_expediente
      LEFT JOIN serviciosiiipp.cita c ON c.id_reserva = r.id
      LEFT JOIN seguridad.estado cstate ON cstate.id = c.id_estado
      LEFT JOIN LATERAL (
        SELECT a.id_usuario,
          concat_ws(' ', rp.nombres, rp.primer_apellido, rp.segundo_apellido) AS nombre
        FROM serviciosiiipp.servicio_personal a
        JOIN seguridad.rol ar ON ar.id = a.id_rol AND ar.id_estado = 1
        JOIN seguridad.usuario ru ON ru.id = a.id_usuario AND ru.id_estado = 1 AND ru._deleted_at IS NULL
        JOIN seguridad.persona rp ON rp.id = ru.id_persona
        WHERE a.id_servicio = r.id_servicio AND a.id_estado = 1
          AND lower(ar.descripcion) LIKE '%responsable%'
          AND a.fecha_inicio <= r.fecha AND (a.fecha_fin IS NULL OR a.fecha_fin >= r.fecha)
        ORDER BY a.fecha_inicio DESC LIMIT 1
      ) responsible ON true
      LEFT JOIN seguridad.usuario owner_user ON owner_user.id = COALESCE(responsible.id_usuario, c.id_responsable, case_file.id_responsable)
      LEFT JOIN seguridad.persona owner_person ON owner_person.id = owner_user.id_persona
      JOIN serviciosiiipp.servicio service ON service.id = r.id_servicio
      JOIN seguridad.persona patient ON patient.id = case_file.id_persona
      LEFT JOIN seguridad.usuario professional ON professional.id = COALESCE(c.id_practicante, responsible.id_usuario, c.id_responsable, r.id_profesional)
      LEFT JOIN seguridad.persona professional_person ON professional_person.id = professional.id_persona
      WHERE r.estado_reserva::text <> 'Cancelada' AND case_file.deleted_at IS NULL

      UNION ALL

      SELECT
        'bloque:' || block.id::text || ':' || day::date::text AS id, 'BLOQUE'::text AS tipo_evento,
        day::date AS fecha, block.hora_inicio, block.hora_fin, block.id_profesional,
        concat_ws(' ', block_person.nombres, block_person.primer_apellido, block_person.segundo_apellido) AS profesional,
        responsible.id_usuario AS id_responsable, responsible.nombre AS responsable,
        block.id_servicio, service.servicio AS servicio, NULL::varchar AS codigo_caso,
        NULL::text AS paciente, block.tipo::text AS estado, block.motivo::text AS motivo
      FROM serviciosiiipp.bloque_agenda block
      CROSS JOIN LATERAL generate_series(block.fecha_inicio, block.fecha_fin, interval '1 day') day
      LEFT JOIN serviciosiiipp.servicio service ON service.id = block.id_servicio
      LEFT JOIN seguridad.usuario block_user ON block_user.id = block.id_profesional
      LEFT JOIN seguridad.persona block_person ON block_person.id = block_user.id_persona
      LEFT JOIN LATERAL (
        SELECT a.id_usuario,
          concat_ws(' ', rp.nombres, rp.primer_apellido, rp.segundo_apellido) AS nombre
        FROM serviciosiiipp.servicio_personal a
        JOIN seguridad.rol ar ON ar.id = a.id_rol AND ar.id_estado = 1
        JOIN seguridad.usuario ru ON ru.id = a.id_usuario AND ru.id_estado = 1 AND ru._deleted_at IS NULL
        JOIN seguridad.persona rp ON rp.id = ru.id_persona
        WHERE (a.id_servicio = block.id_servicio OR (
          block.id_servicio IS NULL AND block.id_profesional IS NOT NULL AND a.id_servicio IN (
            SELECT pa.id_servicio FROM serviciosiiipp.servicio_personal pa
            WHERE pa.id_usuario = block.id_profesional AND pa.id_estado = 1
              AND pa.fecha_inicio <= day::date AND (pa.fecha_fin IS NULL OR pa.fecha_fin >= day::date)
          )
        ))
          AND a.id_estado = 1 AND lower(ar.descripcion) LIKE '%responsable%'
          AND a.fecha_inicio <= day::date AND (a.fecha_fin IS NULL OR a.fecha_fin >= day::date)
        ORDER BY a.fecha_inicio DESC LIMIT 1
      ) responsible ON true
      WHERE block.id_estado = 1;
    `);
  }

  async down(): Promise<void> {
    throw new Error('No revertir la vista de agenda sin respaldar y revisar citas y asignaciones.');
  }
}
