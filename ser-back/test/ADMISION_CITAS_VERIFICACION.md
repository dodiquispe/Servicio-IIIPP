# Admision, pagos y citas (flujo E2)

## Uso

- Admision inicial: `/reserva/admision` valida CI y crea o recupera la persona. La reserva pública en `/reserva` guarda persona, servicio, fecha, horario, motivo y datos de facturacion opcionales; no abre expediente ni asigna profesional en ese momento.
- Registro de pago: solo Administrador, desde `/administracion/reservas-pagos`. El pago es manual; fecha de confirmacion se genera en servidor. No hay pago simulado ni carga de comprobante.
- Al registrar el pago, el backend valida nuevamente cupo, agenda y bloqueos dentro de una transaccion; crea/reutiliza expediente y cita `AGENDADA` si todo sigue disponible.
- Secretaria consulta `/secretaria/pagos` en modo lectura (estado, monto y fecha de pago).
- Agenda: `/administracion/agenda` permite seguimiento de cita, asignacion, cancelacion y reagendamiento conforme a roles. Responsable o Practicante asignado registra asistencia despues de la hora de inicio.

## Persistencia y seguridad

La migracion TypeORM `1796688000000-reservas-pagos-manual` y la propuesta SQL aditiva en `docs/sql/E2_pagos_reservas_aditiva.sql` preparan los campos/codigos nuevos sin borrar columnas de comprobante historicas. La migracion no se ha ejecutado. TypeORM `synchronize` permanece desactivado; el despliegue debe ejecutar migraciones deliberadamente luego de respaldo y verificacion del esquema.

Las mutaciones de registro manual y cambio administrativo requieren rol Administrador. Secretaria solo visualiza pagos. Los pagos y citas se escriben en la misma transaccion; se usan bloqueos por reserva, servicio/fecha y responsable/fecha y se vuelve a comprobar el horario antes de confirmar. La asistencia requiere una cita confirmada y hora iniciada. Los cambios administrativos requieren motivo y guardan auditoria con actor y estado anterior/nuevo.

## Verificacion

No se ejecutaron pruebas, lint ni compilacion en este entorno: el shim de Node informa que no hay una version activa configurada. La verificacion queda pendiente en un entorno con Node instalado/configurado y base de prueba disponible. No se consulto ni modifico una base activa.
