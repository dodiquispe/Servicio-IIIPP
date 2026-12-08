# Auditoría E2: pagos, reservas y estados

**Fecha:** 8 de diciembre de 2026. Alcance de revisión: código/documentación del repositorio. No se consultó base activa, secretos, logs productivos ni se ejecutaron migraciones.

## Resultado

- Pago manual reservado a Administrador; fecha confirmada generada por el servidor. No se expone pago simulado ni recepción/lectura de comprobantes en la aplicación.
- Secretaria consulta únicamente datos de pago, estado, monto y fecha de confirmación.
- La gestión administrativa exige Administrador, motivo, y guarda actor, tipo, código anterior/nuevo y fecha en actividad de cuenta.
- La reserva pública no requiere expediente ni profesional. Expediente y cita se crean al registrar el pago, después de validar la disponibilidad en una transacción.
- El sistema exige 60 minutos de anticipación y no impone límite máximo de fecha para reservar.
- La asistencia se registra por Responsable o Practicante asignado después de la hora de inicio.
- Panel de proveedor: únicamente informa “Sin integración”; Acuario/Libélula y facturación requieren datos de DTIC.

## Riesgos/pendientes verificables

1. La migración aditiva `1796688000000-reservas-pagos-manual` y su propuesta SQL no se han aplicado. Hay que validar nombres, FKs, valores y datos históricos sobre una copia de respaldo antes de desplegar.
2. Reserva mantiene enums de legado además del nuevo catálogo `ESTADO`; evitar declarar una fuente de verdad consolidada hasta definir mapeo y datos reales.
3. `SERVICIO.monto_base` es opcional. Al crear un estado de pago pendiente sin pago anterior se inicializa en `0.00`; establecer tarifas antes de usar esa acción.
4. `EXPIRADA` no tiene cron ni plazo: por ahora es un cambio administrativo manual.
5. Build, lint, pruebas unitarias/E2E y revisión visual quedan sin ejecutar: el comando Node disponible indica que no hay una versión activa configurada.
6. Sin servicio externo de pago: no hay confirmación remota, idempotencia del proveedor ni emisión de factura conectada.

## Documentos

- [Flujo de pagos y estados](FLUJO_PAGOS.md)
- [Seguimiento de estados](ESTADOS_SEGUIMIENTO.md)
- [Marco de integración externa](INTEGRACION_PAGOS.md)
- [Propuesta SQL aditiva](sql/E2_pagos_reservas_aditiva.sql)

No se alteró la base de datos y la migración sigue pendiente de despliegue.
