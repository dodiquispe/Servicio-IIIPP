-- Ejecutar en la base de pruebas tras el respaldo.
-- E2 IIIPP: esquema aditivo para reservas, estados y pago manual.
-- Destino previsto: base de PRUEBAS en Neon. No ejecutar sin confirmar host y respaldo.
-- Idempotente para re-ejecuciones. No borra columnas, filas, estados ni capacidad.

BEGIN;

ALTER TYPE serviciosiiipp.reserva_estado_reserva_enum ADD VALUE IF NOT EXISTS 'Expirada';

ALTER TABLE seguridad.estado
  ADD COLUMN IF NOT EXISTS codigo varchar(60);

CREATE UNIQUE INDEX IF NOT EXISTS uq_estado_tipo_codigo
  ON seguridad.estado (tipo, codigo)
  WHERE codigo IS NOT NULL;

-- Asignar códigos a los estados existentes que el código ya busca por descripción.
UPDATE seguridad.estado SET codigo = 'PENDIENTE'
 WHERE tipo = 'ESTADO_PAGO' AND upper(btrim(descripcion)) = 'PENDIENTE' AND codigo IS NULL
   AND (SELECT count(*) FROM seguridad.estado x WHERE x.tipo = 'ESTADO_PAGO' AND upper(btrim(x.descripcion)) = 'PENDIENTE') = 1;
UPDATE seguridad.estado SET codigo = 'PAGADO'
 WHERE tipo = 'ESTADO_PAGO' AND upper(btrim(descripcion)) = 'PAGADO' AND codigo IS NULL
   AND (SELECT count(*) FROM seguridad.estado x WHERE x.tipo = 'ESTADO_PAGO' AND upper(btrim(x.descripcion)) = 'PAGADO') = 1;
UPDATE seguridad.estado SET codigo = 'AGENDADA'
 WHERE tipo = 'ESTADO_CITA' AND upper(btrim(descripcion)) = 'AGENDADA' AND codigo IS NULL
   AND (SELECT count(*) FROM seguridad.estado x WHERE x.tipo = 'ESTADO_CITA' AND upper(btrim(x.descripcion)) = 'AGENDADA') = 1;
UPDATE seguridad.estado e SET codigo = upper(btrim(e.descripcion))
 WHERE e.tipo = 'ESTADO_CITA' AND e.codigo IS NULL
   AND upper(btrim(e.descripcion)) IN ('EN_ATENCION', 'ATENDIDA', 'NO_ASISTIO', 'CANCELADA', 'REAGENDADA')
   AND (SELECT count(*) FROM seguridad.estado x WHERE x.tipo = e.tipo AND upper(btrim(x.descripcion)) = upper(btrim(e.descripcion))) = 1;

INSERT INTO seguridad.estado (id_estado, descripcion, tipo, codigo)
SELECT 1, v.descripcion, v.tipo, v.codigo
FROM (VALUES
  ('Reservada', 'ESTADO_RESERVA', 'RESERVADA'),
  ('Pagada', 'ESTADO_RESERVA', 'PAGADA'),
  ('Cancelada', 'ESTADO_RESERVA', 'CANCELADA'),
  ('Reagendada', 'ESTADO_RESERVA', 'REAGENDADA'),
  ('Expirada', 'ESTADO_RESERVA', 'EXPIRADA'),
  ('Pendiente', 'ESTADO_PAGO', 'PENDIENTE'),
  ('Pagado', 'ESTADO_PAGO', 'PAGADO'),
  ('No pagado', 'ESTADO_PAGO', 'NO_PAGADO'),
  ('Asistió', 'ESTADO_CITA', 'ASISTIO'),
  ('No asistió', 'ESTADO_CITA', 'NO_ASISTIO'),
  ('Cancelada', 'ESTADO_CITA', 'CANCELADA'),
  ('Reagendada', 'ESTADO_CITA', 'REAGENDADA')
) AS v(descripcion, tipo, codigo)
WHERE NOT EXISTS (
  SELECT 1 FROM seguridad.estado e WHERE e.tipo = v.tipo AND e.codigo = v.codigo
) AND NOT EXISTS (
  SELECT 1 FROM seguridad.estado e WHERE e.tipo = v.tipo AND upper(btrim(e.descripcion)) = upper(btrim(v.descripcion))
);

ALTER TABLE serviciosiiipp.reserva
  ADD COLUMN IF NOT EXISTS id_persona varchar(50),
  ADD COLUMN IF NOT EXISTS id_estado integer,
  ADD COLUMN IF NOT EXISTS motivo_consulta varchar(500);

-- Backfill sin asumir el esquema de expediente: conserva reserva.id_expediente intacto.
UPDATE serviciosiiipp.reserva r SET id_persona = e.id_persona
FROM serviciosiiipp.expediente e
WHERE r.id_expediente = e.id AND r.id_persona IS NULL;
UPDATE serviciosiiipp.reserva r SET motivo_consulta = e.motivo_consulta
FROM serviciosiiipp.expediente e
WHERE r.id_expediente = e.id AND r.motivo_consulta IS NULL;

ALTER TABLE serviciosiiipp.reserva
  ALTER COLUMN id_expediente DROP NOT NULL,
  ALTER COLUMN id_profesional DROP NOT NULL;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_reserva_persona') THEN
    ALTER TABLE serviciosiiipp.reserva ADD CONSTRAINT fk_reserva_persona
      FOREIGN KEY (id_persona) REFERENCES seguridad.persona(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_reserva_estado') THEN
    ALTER TABLE serviciosiiipp.reserva ADD CONSTRAINT fk_reserva_estado
      FOREIGN KEY (id_estado) REFERENCES seguridad.estado(id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS ix_reserva_id_persona ON serviciosiiipp.reserva(id_persona);
CREATE INDEX IF NOT EXISTS ix_reserva_id_estado ON serviciosiiipp.reserva(id_estado);

-- Codificar estados legacy y establecer la fuente de verdad de reserva.
UPDATE serviciosiiipp.reserva r SET id_estado = e.id
FROM seguridad.estado e
WHERE e.tipo = 'ESTADO_RESERVA' AND e.codigo = CASE upper(btrim(r.estado_reserva::text))
  WHEN 'RESERVADA' THEN 'RESERVADA'
  WHEN 'PAGADA' THEN 'PAGADA'
  WHEN 'CANCELADA' THEN 'CANCELADA'
  WHEN 'REAGENDADA' THEN 'REAGENDADA'
  ELSE NULL END
AND r.id_estado IS NULL;

ALTER TABLE serviciosiiipp.servicio
  ADD COLUMN IF NOT EXISTS monto_base numeric(10,2);
ALTER TABLE serviciosiiipp.pago
  ADD COLUMN IF NOT EXISTS observacion text;

-- Recursos de navegación para la vista de Administración y la consulta de Secretaría.
INSERT INTO seguridad.recurso (id, title, path, icon, id_estado)
SELECT gen_random_uuid()::text, v.title, v.path, v.icon, 1
FROM (VALUES
  ('Reservas y pagos', '/administracion/reservas-pagos', 'mdi-cash-register'),
  ('Pagos', '/secretaria/pagos', 'mdi-cash')
) AS v(title, path, icon)
WHERE NOT EXISTS (SELECT 1 FROM seguridad.recurso r WHERE r.path = v.path AND r.id_estado = 1 AND r._deleted_at IS NULL);

INSERT INTO seguridad.rol_recurso (id, id_rol, id_recurso, id_estado)
SELECT gen_random_uuid(), r.id_rol, x.id_recurso, 1
FROM (VALUES
  ('administrador', '/administracion/reservas-pagos'),
  ('secretaria', '/secretaria/pagos')
) AS v(rol, path)
JOIN LATERAL (SELECT id AS id_rol FROM seguridad.rol WHERE lower(btrim(descripcion)) = v.rol AND id_estado = 1 ORDER BY id LIMIT 1) r ON true
JOIN LATERAL (SELECT id AS id_recurso FROM seguridad.recurso WHERE path = v.path AND id_estado = 1 AND _deleted_at IS NULL ORDER BY id LIMIT 1) x ON true
WHERE NOT EXISTS (SELECT 1 FROM seguridad.rol_recurso rr WHERE rr.id_rol = r.id_rol AND rr.id_recurso = x.id_recurso);

COMMIT;

-- Revisar y completar manualmente montos_base antes de habilitar el pago en producción.
-- comprobante_pago/comprobante_mime_type/comprobante_url se conservan por ahora; su retiro
-- requiere auditoría de datos y una migración futura aprobada.

BEGIN;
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

-- Completa Expirada si quedó sin código. E2 ya incluye cuatro estados.
UPDATE serviciosiiipp.reserva r SET id_estado = e.id
FROM seguridad.estado e
WHERE r.id_estado IS NULL AND upper(btrim(r.estado_reserva::text)) = 'EXPIRADA'
  AND e.tipo = 'ESTADO_RESERVA' AND e.codigo = 'EXPIRADA';

-- Separa el estado de la reserva pagada de la asistencia conservada en cita.
UPDATE serviciosiiipp.reserva r SET id_estado = e.id
FROM seguridad.estado e
WHERE r.id_estado IS NULL AND r.estado_reserva::text = 'No asistió' AND r.estado_pago::text = 'Pagado'
  AND e.tipo = 'ESTADO_RESERVA' AND e.codigo = 'PAGADA'
  AND EXISTS (
    SELECT 1 FROM serviciosiiipp.cita c JOIN seguridad.estado ce ON ce.id = c.id_estado
    WHERE c.id_reserva = r.id AND ce.tipo = 'ESTADO_CITA'
      AND COALESCE(ce.codigo, upper(btrim(ce.descripcion))) = 'NO_ASISTIO'
  );
COMMIT;

-- Citas agendadas fuera del periodo. Consulta de solo lectura.
WITH periodo AS (
  SELECT max(valor) FILTER (WHERE tipo = 'periodo_atencion_inicio') AS inicio,
         max(valor) FILTER (WHERE tipo = 'periodo_atencion_fin') AS fin
  FROM public.parametro WHERE id_estado = 1
)
SELECT c.id_reserva, c.id_servicio, c.fecha, c.hora_inicio
FROM serviciosiiipp.cita c JOIN seguridad.estado e ON e.id = c.id_estado
CROSS JOIN periodo p
WHERE e.tipo = 'ESTADO_CITA' AND e.codigo IN ('AGENDADA', 'REAGENDADA')
  AND to_char(c.fecha, 'MM-DD') NOT BETWEEN p.inicio AND p.fin
ORDER BY c.fecha, c.hora_inicio;
