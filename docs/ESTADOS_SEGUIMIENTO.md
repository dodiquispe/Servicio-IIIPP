# Seguimiento de estados y alcance E2

**Actualizado:** 8 de diciembre de 2026. Este documento refleja la implementación del repositorio, no una base desplegada. La migración está preparada y pendiente de aplicación.

| Elemento | Estado en código | Evidencia / pendiente |
|---|---|---|
| Reserva pública por persona, sin expediente ni profesional | Implementado | `AtencionService.createReservaPublica`; confirmar tras migrar esquema y ejecutar pruebas. |
| Anticipación mínima de 60 minutos, sin fecha máxima | Implementado | Validación de reserva pública y calendario; pruebas pendientes. |
| Pago manual, sin simulación ni comprobante | Implementado | `CitasService.registrarPagoManual`; columnas históricas de comprobante se conservan en BD. |
| Pago y cita en una transacción | Implementado | Validación de cupo, horario, bloqueos y responsable; expediente idempotente; pruebas pendientes. |
| Secretaria consulta pagos | Implementado en permisos/UI | Solo lectura de estado, monto y fecha de confirmación. |
| Cambios administrativos de estado por Administrador | Implementado | `cambiarEstadoGestion`, motivo obligatorio y bitácora anterior/nuevo/actor/fecha. |
| Asistencia por responsable/practicante asignado | Implementado en código | Solo luego del inicio de la cita. |
| Panel externo de pagos | Implementado como sin integración | Confirmación de interfaces y facturación pendiente con DTIC. |
| Aplicar migración aditiva | Pendiente | Requiere copia respaldada, revisión de esquema y aprobación de despliegue. No se ejecutó SQL. |
| Build, pruebas y revisión visual | Pendiente | El entorno no tiene versión Node activa configurada. |

## Decisiones aún abiertas

- Tarifas por servicio: `monto_base` está agregado como campo opcional; definir quién lo mantiene y cargar valores antes de usar el flujo administrativo de pagos pendientes (valor inicial actual `0.00`).
- Caducidad: `EXPIRADA` puede establecerse manualmente por Administrador; no hay regla automática/plazo configurado.
- Integración externa y facturación: consultar DTIC; el panel actual no simula integración.
- Catálogo de estados: el enum histórico de reserva convive con `ESTADO.codigo` y `RESERVA.id_estado`; consolidar requiere inventario y plan de migración aparte.

Para la transición de pagos, actores y estados ver [FLUJO_PAGOS.md](FLUJO_PAGOS.md). Para la conexión futura, ver [INTEGRACION_PAGOS.md](INTEGRACION_PAGOS.md).

## E3 — Responsable por servicio y catálogo de estados

- La tabla del Coordinador se implementó en `/administracion/responsables-servicio`. Lista servicios activos, responsable vigente y citas futuras con estado `AGENDADA`; permite asignar, cambiar y dar de baja lógicamente. El selector común acepta usuarios con rol Responsable activo aunque ya tengan otras asignaciones.
- Las altas/cambios/bajas usan transacciones y bloqueos por usuario y servicio; una baja de asignación conserva activo el rol del usuario. La baja de cuenta termina sus asignaciones y revoca tokens. Cada cambio deja auditoría con actor, fecha, asignación/servicio y valores relevantes.
- La agenda semanal ahora prioriza al responsable vigente del servicio para citas futuras; la migración aditiva `1796774400000-agenda-responsable-vigente` recrea la vista `v_agenda_semanal` con esa regla.
- `ESTADO.tipo` ya estaba en entidad/esquema; no se preparó otra columna ni SQL de clasificación. La pantalla `/administracion/estados` agrupa CRUD por tipo. Estados con `codigo` de sistema no se editan ni dan de baja; las bajas del resto verifican FKs reales hacia `seguridad.estado`.
- El código aplica exclusión por transacción/bloqueo de servicio y validación de solapamiento para responsables. No se localizó un índice único parcial para responsable en las migraciones versionadas; no se pudo inspeccionar el catálogo de Neon. La base desplegada debe confirmarse antes de afirmar que ese índice existe.
- El seed incorpora los recursos `/administracion/responsables-servicio` (Coordinador) y `/administracion/estados` (Administrador). El SQL manual está en [E3_recursos_responsables_estados.sql](sql/E3_recursos_responsables_estados.sql).

Las pruebas E3 agregadas están pendientes de ejecución: Node no tiene versión activa configurada y la prueba E2E requiere base local de pruebas.
