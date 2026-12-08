-- E3: recursos del Coordinador y Administrador. Script aditivo e idempotente.
-- Ejecutar en la base de PRUEBAS tras respaldo y revisión; no modifica estados ni datos de negocio.
BEGIN;

INSERT INTO seguridad.recurso (id, title, path, icon, id_estado)
SELECT gen_random_uuid()::text, v.title, v.path, v.icon, 1
FROM (VALUES
  ('Responsables por servicio', '/administracion/responsables-servicio', 'mdi-account-tie'),
  ('Estados', '/administracion/estados', 'mdi-list-status')
) AS v(title, path, icon)
WHERE NOT EXISTS (
  SELECT 1 FROM seguridad.recurso r
  WHERE r.path = v.path AND r.id_estado = 1 AND r._deleted_at IS NULL
);

INSERT INTO seguridad.rol_recurso (id, id_rol, id_recurso, id_estado)
SELECT gen_random_uuid(), role.id_rol, resource.id_recurso, 1
FROM (VALUES
  ('coordinador', '/administracion/responsables-servicio'),
  ('administrador', '/administracion/estados')
) AS grant_row(role_name, path)
JOIN LATERAL (
  SELECT id AS id_rol FROM seguridad.rol
  WHERE lower(btrim(descripcion)) = grant_row.role_name AND id_estado = 1
  ORDER BY id LIMIT 1
) role ON true
JOIN LATERAL (
  SELECT id AS id_recurso FROM seguridad.recurso
  WHERE path = grant_row.path AND id_estado = 1 AND _deleted_at IS NULL
  ORDER BY id LIMIT 1
) resource ON true
WHERE NOT EXISTS (
  SELECT 1 FROM seguridad.rol_recurso rr
  WHERE rr.id_rol = role.id_rol AND rr.id_recurso = resource.id_recurso
    AND rr.id_estado = 1 AND rr._deleted_at IS NULL
);

COMMIT;
