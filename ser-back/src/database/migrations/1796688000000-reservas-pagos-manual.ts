import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Additive schema needed for reservations without case/professional and manual payments. */
export class ReservasPagosManual1796688000000 implements MigrationInterface {
  name = 'ReservasPagosManual1796688000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE serviciosiiipp.reserva_estado_reserva_enum ADD VALUE IF NOT EXISTS 'Expirada'`);
    await queryRunner.query(`ALTER TABLE seguridad.estado ADD COLUMN IF NOT EXISTS codigo varchar(60)`);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS uq_estado_tipo_codigo ON seguridad.estado(tipo, codigo) WHERE codigo IS NOT NULL`);
    await queryRunner.query(`
      UPDATE seguridad.estado e SET codigo = CASE upper(btrim(e.descripcion))
        WHEN 'PENDIENTE' THEN 'PENDIENTE' WHEN 'PAGADO' THEN 'PAGADO' WHEN 'AGENDADA' THEN 'AGENDADA' END
      WHERE e.codigo IS NULL AND ((e.tipo = 'ESTADO_PAGO' AND upper(btrim(e.descripcion)) IN ('PENDIENTE', 'PAGADO'))
        OR (e.tipo = 'ESTADO_CITA' AND upper(btrim(e.descripcion)) = 'AGENDADA'))
        AND (SELECT count(*) FROM seguridad.estado x WHERE x.tipo = e.tipo AND upper(btrim(x.descripcion)) = upper(btrim(e.descripcion))) = 1
    `);
    await queryRunner.query(`UPDATE seguridad.estado e SET codigo=upper(btrim(e.descripcion)) WHERE e.tipo='ESTADO_CITA' AND e.codigo IS NULL AND upper(btrim(e.descripcion)) IN ('EN_ATENCION','ATENDIDA','NO_ASISTIO','CANCELADA','REAGENDADA') AND (SELECT count(*) FROM seguridad.estado x WHERE x.tipo=e.tipo AND upper(btrim(x.descripcion))=upper(btrim(e.descripcion)))=1`);
    await queryRunner.query(`
      INSERT INTO seguridad.estado(id_estado, descripcion, tipo, codigo)
      SELECT 1, v.descripcion, v.tipo, v.codigo FROM (VALUES
        ('Reservada','ESTADO_RESERVA','RESERVADA'),('Pagada','ESTADO_RESERVA','PAGADA'),
        ('Cancelada','ESTADO_RESERVA','CANCELADA'),('Reagendada','ESTADO_RESERVA','REAGENDADA'),
        ('Expirada','ESTADO_RESERVA','EXPIRADA'),('Pendiente','ESTADO_PAGO','PENDIENTE'),
        ('Pagado','ESTADO_PAGO','PAGADO'),('No pagado','ESTADO_PAGO','NO_PAGADO'),
        ('Asistió','ESTADO_CITA','ASISTIO'),('No asistió','ESTADO_CITA','NO_ASISTIO'),
        ('Cancelada','ESTADO_CITA','CANCELADA'),('Reagendada','ESTADO_CITA','REAGENDADA')
      ) v(descripcion,tipo,codigo)
      WHERE NOT EXISTS (SELECT 1 FROM seguridad.estado e WHERE e.tipo=v.tipo AND e.codigo=v.codigo)
        AND NOT EXISTS (SELECT 1 FROM seguridad.estado e WHERE e.tipo=v.tipo AND upper(btrim(e.descripcion))=upper(btrim(v.descripcion)))
    `);
    await queryRunner.query(`
      ALTER TABLE serviciosiiipp.reserva ADD COLUMN IF NOT EXISTS id_persona varchar(50),
        ADD COLUMN IF NOT EXISTS id_estado integer, ADD COLUMN IF NOT EXISTS motivo_consulta varchar(500)
    `);
    await queryRunner.query(`UPDATE serviciosiiipp.reserva r SET id_persona=e.id_persona, motivo_consulta=e.motivo_consulta FROM serviciosiiipp.expediente e WHERE e.id=r.id_expediente AND (r.id_persona IS NULL OR r.motivo_consulta IS NULL)`);
    await queryRunner.query(`ALTER TABLE serviciosiiipp.reserva ALTER COLUMN id_expediente DROP NOT NULL, ALTER COLUMN id_profesional DROP NOT NULL`);
    await queryRunner.query(`DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_reserva_persona') THEN ALTER TABLE serviciosiiipp.reserva ADD CONSTRAINT fk_reserva_persona FOREIGN KEY(id_persona) REFERENCES seguridad.persona(id); END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_reserva_estado') THEN ALTER TABLE serviciosiiipp.reserva ADD CONSTRAINT fk_reserva_estado FOREIGN KEY(id_estado) REFERENCES seguridad.estado(id); END IF;
    END $$`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS ix_reserva_id_persona ON serviciosiiipp.reserva(id_persona)`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS ix_reserva_id_estado ON serviciosiiipp.reserva(id_estado)`);
    await queryRunner.query(`UPDATE serviciosiiipp.reserva r SET id_estado=e.id FROM seguridad.estado e WHERE e.tipo='ESTADO_RESERVA' AND e.codigo=CASE upper(btrim(r.estado_reserva::text)) WHEN 'RESERVADA' THEN 'RESERVADA' WHEN 'PAGADA' THEN 'PAGADA' WHEN 'CANCELADA' THEN 'CANCELADA' WHEN 'REAGENDADA' THEN 'REAGENDADA' ELSE NULL END AND r.id_estado IS NULL`);
    await queryRunner.query(`ALTER TABLE serviciosiiipp.servicio ADD COLUMN IF NOT EXISTS monto_base numeric(10,2)`);
    await queryRunner.query(`ALTER TABLE serviciosiiipp.pago ADD COLUMN IF NOT EXISTS observacion text`);
    await queryRunner.query(`INSERT INTO seguridad.recurso(id,title,path,icon,id_estado) SELECT gen_random_uuid()::text,v.title,v.path,v.icon,1 FROM (VALUES ('Reservas y pagos','/administracion/reservas-pagos','mdi-cash-register'),('Pagos','/secretaria/pagos','mdi-cash')) v(title,path,icon) WHERE NOT EXISTS (SELECT 1 FROM seguridad.recurso r WHERE r.path=v.path AND r.id_estado=1 AND r._deleted_at IS NULL)`);
    await queryRunner.query(`INSERT INTO seguridad.rol_recurso(id,id_rol,id_recurso,id_estado) SELECT gen_random_uuid(),r.id_rol,x.id_recurso,1 FROM (VALUES ('administrador','/administracion/reservas-pagos'),('secretaria','/secretaria/pagos')) v(rol,path) JOIN LATERAL (SELECT id AS id_rol FROM seguridad.rol WHERE lower(btrim(descripcion))=v.rol AND id_estado=1 ORDER BY id LIMIT 1) r ON true JOIN LATERAL (SELECT id AS id_recurso FROM seguridad.recurso WHERE path=v.path AND id_estado=1 AND _deleted_at IS NULL ORDER BY id LIMIT 1) x ON true WHERE NOT EXISTS (SELECT 1 FROM seguridad.rol_recurso rr WHERE rr.id_rol=r.id_rol AND rr.id_recurso=x.id_recurso AND rr.id_estado=1 AND rr._deleted_at IS NULL)`);
  }

  async down(): Promise<void> {
    throw new Error('La migración es aditiva y no se revierte sin una revisión explícita de datos.');
  }
}
