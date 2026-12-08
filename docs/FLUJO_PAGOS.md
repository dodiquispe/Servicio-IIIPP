# Flujo de pagos, reservas y estados (implementación E2)

**Revisión:** 8 de diciembre de 2026. Describe el código del repositorio después de E2; la migración aditiva está preparada, pero no se ha ejecutado en ninguna base de datos. No se ejecutaron pruebas ni compilación por falta de una versión Node activa en este entorno.

## Flujo implementado

1. La persona verifica su identidad en admisión. `createReservaPublica` crea la reserva como `RESERVADA`, vinculada a `id_persona` y al servicio. No crea expediente ni cita y deja `id_expediente`/`id_profesional` nulos. El motivo es obligatorio; NIT y razón social son opcionales. La reserva pública exige al menos 60 minutos de anticipación y no aplica un límite máximo de fecha.
2. Solo el Administrador puede registrar manualmente el pago mediante `registrarPagoManual`. Se registra método `MANUAL`, monto positivo, referencia y observación opcionales y `fecha_confirmacion` generada por el servidor. No existe pago simulado ni carga de comprobante.
3. En una transacción, el backend bloquea la reserva y el cupo por servicio/fecha, obtiene el responsable vigente, bloquea su agenda, crea o reutiliza idempotentemente el expediente y valida nuevamente disponibilidad, bloqueos y capacidad. Si la validación falla, la transacción no registra el pago ni agenda.
4. Si pasa la validación, `PAGO` queda `PAGADO`, `RESERVA` queda `PAGADA` y se crea `CITA` en `AGENDADA`, enlazada a expediente, responsable y reserva. La marca de pago y la cita se confirman juntas.
5. Solo Responsable o Practicante asignado registra asistencia, después de la hora de inicio. La cita queda `ASISTIO` o `NO_ASISTIO` y la reserva refleja la misma asistencia.

## Estados y responsables

| Registro | Estados/códigos usados | Quién dispara la transición |
|---|---|---|
| Reserva | `RESERVADA` al crear; `PAGADA` al registrar pago; `CANCELADA`/`EXPIRADA` por gestión; `REAGENDADA` por flujo de cita; `ASISTIO`/`NO_ASISTIO` por asistencia | Público crea `RESERVADA`; Administrador registra el pago o gestiona estados; Administrador ejecuta reagendamiento; Responsable/Practicante asignado registra asistencia. |
| Pago | `PAGADO` al registrar pago manual; `PENDIENTE` o `NO_PAGADO` se gestionan desde estados administrativos | Solo Administrador cambia estado de pago o registra manualmente el pago. Secretaria solo consulta pagos, estado, monto y fecha de confirmación. |
| Cita | `AGENDADA` al completarse el pago; `CANCELADA` por gestión; `REAGENDADA` al reagendar; `ASISTIO`/`NO_ASISTIO` al registrar asistencia | Administrador gestiona estado/reagenda; Responsable o Practicante asignado registra asistencia. |

El modelo conserva `RESERVA.estado_reserva` y `estado_pago` además de `ESTADO` para Pago y Cita. La migración E2 añade `ESTADO.codigo` y `RESERVA.id_estado`, por lo que hasta aplicar la migración el despliegue debe contar con el esquema requerido. Los códigos de estado de reserva conviven con el enum heredado; no se ha hecho una consolidación destructiva.

## Operaciones y permisos

| Operación | Permiso | Efecto |
|---|---|---|
| `createReservaPublica` | Pública | Reserva sin expediente/profesional/cita; persiste datos de facturación opcionales. |
| `registrarPagoManual` | Administrador | Registra pago manual y, atómicamente, crea/reutiliza expediente y cita agendada. |
| `cambiarEstadoGestion` | Administrador | Cambia estados permitidos con motivo obligatorio y auditoría de estado anterior/nuevo, actor y fecha. `PAGADA`, asistencia y reagendamiento requieren su flujo dedicado. |
| `pagosReserva` / vista Secretaria | Secretaria | Solo lectura; muestra estado, monto y fecha pagada. |
| `marcarAsistencia` | Responsable/Practicante asignado | Registra asistencia después de la hora de cita. |
| `createReagendamiento` | Administrador | Reagenda mediante la operación dedicada y registra el motivo/historial. |

## Marco de pago externo

La pantalla administrativa informa **Sin integración**. No hay conexión con Acuario, Libélula u otra pasarela: no se crean transacciones proveedor, no se consulta estado remoto y no se muestra monto/fecha de un proveedor. Referencia y observación son datos manuales. Ver [INTEGRACION_PAGOS.md](INTEGRACION_PAGOS.md).

## Diferencias frente a la adenda v2

- Implementado en código: reserva pública sin expediente/profesional; pago manual sin simulación/comprobante; registro atómico de pago y cita; Secretaria de solo lectura; permisos de cambio concentrados en Administrador; motivo/auditoría para gestión; sin fecha máxima de reserva.
- Pendiente de despliegue: aplicar la migración aditiva SQL/TypeORM y validarla contra una copia respaldada del esquema y datos reales. No se ha ejecutado SQL.
- Sin integración externa: el panel es informativo y los pagos se registran manualmente hasta que DTIC confirme interfaces, mecanismo de confirmación y ambiente.
- Pendiente de verificación: compilación, pruebas unitarias/E2E y revisión visual no se pudieron ejecutar porque el entorno no tiene versión Node activa.
- Requiere decisión: cómo se fijará el monto por servicio en todos los ambientes; el nuevo campo `SERVICIO.monto_base` aún puede ser nulo, así que al administrar un pago pendiente sin fila previa el sistema usa `0.00` como valor inicial.

## Preguntas pendientes

1. DTIC: especificación de Acuario/Libélula, ambiente de prueba, datos y firma de la confirmación, reintentos/idempotencia y responsable de facturación.
2. ¿Qué montos y moneda se asignarán por servicio, y quién mantendrá ese catálogo antes de integrar pasarela?
3. ¿Qué reglas de negocio y plazos disparan `EXPIRADA`? Actualmente el Administrador puede establecerlo manualmente.
4. ¿Qué respaldo/copia de base se usará para ensayar y aprobar la migración en cada ambiente?
5. ¿La fecha visible como pagada será siempre `PAGO.fecha_confirmacion`? El código la genera al registrar el pago manual.
