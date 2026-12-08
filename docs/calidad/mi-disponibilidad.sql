BEGIN;
SELECT pg_advisory_xact_lock(hashtext('iiipp-seed-prod'));

INSERT INTO seguridad.recurso (id, title, path, icon, id_estado)
SELECT gen_random_uuid()::text, 'Mi disponibilidad', '/agenda/disponibilidad', 'mdi-calendar-clock', 1
WHERE NOT EXISTS (
  SELECT 1 FROM seguridad.recurso
  WHERE path = '/agenda/disponibilidad' AND id_estado = 1 AND _deleted_at IS NULL
);

WITH recurso AS (
  SELECT id FROM seguridad.recurso
  WHERE path = '/agenda/disponibilidad' AND id_estado = 1 AND _deleted_at IS NULL
  ORDER BY id LIMIT 1
)
UPDATE seguridad.recurso AS destino
SET title = 'Mi disponibilidad', is_menu = true
FROM recurso WHERE destino.id = recurso.id
  AND (destino.title IS DISTINCT FROM 'Mi disponibilidad' OR NOT destino.is_menu);

INSERT INTO seguridad.rol_recurso (id, id_rol, id_recurso, id_estado)
SELECT gen_random_uuid()::text, rol.id, recurso.id, 1
FROM seguridad.rol AS rol
CROSS JOIN (
  SELECT id FROM seguridad.recurso
  WHERE path = '/agenda/disponibilidad' AND id_estado = 1 AND _deleted_at IS NULL
  ORDER BY id LIMIT 1
) AS recurso
WHERE lower(btrim(rol.descripcion)) IN ('responsable', 'practicante')
  AND rol.id_estado = 1 AND rol._deleted_at IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM seguridad.rol_recurso AS permiso
    WHERE permiso.id_rol = rol.id AND permiso.id_recurso = recurso.id
      AND permiso.id_estado = 1 AND permiso._deleted_at IS NULL
  );
INSERT INTO seguridad.recurso (id, title, path, icon, id_estado)
SELECT gen_random_uuid()::text, 'Asignación', '/asignacion', 'mdi-account-switch', 1
WHERE NOT EXISTS (
  SELECT 1 FROM seguridad.recurso
  WHERE path = '/asignacion' AND id_estado = 1 AND _deleted_at IS NULL
);

INSERT INTO seguridad.rol_recurso (id, id_rol, id_recurso, id_estado)
SELECT gen_random_uuid()::text, rol.id, recurso.id, 1
FROM seguridad.rol AS rol
CROSS JOIN (
  SELECT id FROM seguridad.recurso
  WHERE path = '/asignacion' AND id_estado = 1 AND _deleted_at IS NULL
  ORDER BY id LIMIT 1
) AS recurso
WHERE lower(btrim(rol.descripcion)) IN ('coordinador', 'responsable')
  AND rol.id_estado = 1 AND rol._deleted_at IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM seguridad.rol_recurso AS permiso
    WHERE permiso.id_rol = rol.id AND permiso.id_recurso = recurso.id
      AND permiso.id_estado = 1 AND permiso._deleted_at IS NULL
  );
COMMIT;
