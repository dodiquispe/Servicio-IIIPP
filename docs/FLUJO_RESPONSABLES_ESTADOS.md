# Flujo de responsables por servicio y estados

## Asignar un responsable

```mermaid
flowchart TD
  A[Coordinador abre Responsables por servicio] --> B[Elige servicio sin responsable]
  B --> C[Selector muestra cuentas activas con rol Responsable activo]
  C --> D{Asignación valida}
  D -->|rol vigente, fechas válidas y servicio libre| E[Transacción crea ServicioPersonal activo]
  D -->|servicio ya ocupado o datos inválidos| F[Backend rechaza y no cambia historial]
  E --> G[Auditoría de actor, servicio, usuario y fecha]
  G --> H[Servicio vuelve a estar disponible para reservar]
```

Para cambiar, el backend cierra la asignación anterior con baja lógica y agrega otra fila. El rol Responsable del usuario permanece activo al cerrar una asignación, permitiendo que trabaje en más de un servicio. La validación y los bloqueos transaccionales por servicio impiden asignaciones responsables que se solapen.

Cuando se desactiva la cuenta, el backend cierra sus asignaciones y revoca tokens. Al retirar una asignación de servicio, la tabla informa las citas futuras con estado `AGENDADA` que deben revisarse. La vista semanal selecciona al responsable vigente del servicio para citas en esa fecha, por lo que la cita aparece en la agenda del nuevo responsable después de la reasignación.

## Estados

`seguridad.estado.tipo` ya existe y agrupa los registros. La pantalla administrativa carga el catálogo por páginas y presenta una sección por cada tipo. Permite crear estados personalizados, editar valor/activo y dar de baja. No permite cambiar de grupo. Estados base con `codigo` de sistema permanecen protegidos. El backend rechaza la baja si una FK real a `seguridad.estado` usa el registro y registra actor, estado anterior/nuevo y fecha.

No se necesita migrar la columna `tipo`. Para habilitar los menús en la base, se ofrece [SQL aditivo de recursos](sql/E3_recursos_responsables_estados.sql); la vista de agenda se actualiza mediante la migración TypeORM `1796774400000-agenda-responsable-vigente`. Ninguna se aplicó durante este trabajo.

## Pendiente de confirmar

- No se encontró en las migraciones del repositorio el índice único parcial de responsables que menciona la especificación. La lógica de aplicación sí serializa y valida cambios por servicio. Hace falta confirmar el esquema real de Neon y decidir si agregar una protección equivalente de base de datos.
- Ejecutar la suite unitaria y el E2E sobre una base local o de pruebas para verificar asignación a varios servicios, rechazo de ocupado, baja/reasignación, servicio elegible para reserva y permisos.
