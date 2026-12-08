# Integración futura de pagos

La operación vigente es manual. `registrarPagoManual` guarda el registro en `serviciosiiipp.pago` y, dentro de la misma transacción, valida la disponibilidad, crea o vincula el expediente, marca la reserva pagada y crea la cita agendada. `PagoExternoPanel.vue` es solo lectura y muestra **Sin integración** hasta que exista una conexión aprobada.

## Punto de extensión

La interfaz prevista `PasarelaPagoPort` tendrá `crearOrdenPago` y `confirmarPago`. El adaptador manual será el predeterminado mientras no exista una integración institucional. La tabla `PAGO` conservará la referencia, el monto, método, estado y fechas; `id_transaccion_proveedor` queda reservado para la integración.

## Preguntas para el DTIC

- ¿Qué datos recibe el sistema externo para crear una orden y qué datos devuelve (identificador, referencia, monto, moneda y URL/QR si corresponde)?
- ¿Cómo se comunica la confirmación: respuesta síncrona, webhook, consulta periódica o combinación?
- ¿Cómo se autentican y firman las solicitudes y notificaciones? ¿Qué política de reintentos e idempotencia aplica?
- ¿Cuál es el ambiente de pruebas, cómo se obtienen credenciales de prueba y qué casos de rechazo/reverso se pueden simular?
- ¿Qué sistema emite la factura y qué datos fiscales deben enviarse o recuperarse?
- ¿Qué estados externos existen y cómo se traducen a `PENDIENTE`, `PAGADO` y `NO_PAGADO`?
- ¿Qué equipo opera conciliaciones, reversos, devoluciones y soporte?
