# Seguimiento de casos (estado implementado)

Este documento describe las transiciones verificadas en el código del backend. La ejecución automatizada está pendiente por falta de una versión activa de Node.js en este entorno.

## Flujo de reserva y expediente

```mermaid
stateDiagram-v2
  [*] --> Reservada: reserva web/presencial
  Reservada --> PendientePago: requiere pago
  Reservada --> Agendada: reserva administrativa
  PendientePago --> Pagada: Administrador registra pago
  Pagada --> Agendada: creación/sincronización de cita
  Agendada --> Asistio: Responsable marca asistencia tras hora de inicio
  Agendada --> NoAsistio: Responsable marca no asistencia tras hora de inicio
  Agendada --> Reagendada: modificación autorizada de agenda
  NoAsistio --> Reagendada: reagendamiento
  Agendada --> Cancelada: cancelación permitida
```

Los nombres exactos de estados de pago y reserva tienen además enums legados; el estado actual se persiste en `RESERVA.estado_reserva` y la cita en `ESTADO`. El pago manual y los cambios administrativos de estado están restringidos al Administrador. La sincronización de una reserva pagada a una cita `AGENDADA` se realiza en los servicios de atención al registrar el pago/actualizar la reserva; revisar `docs/FLUJO_PAGOS.md` para la ruta concreta y límites actuales.

## Flujo de expediente

```mermaid
stateDiagram-v2
  [*] --> Activo: creación de expediente desde reserva o administración
  Activo --> Activo: Responsable asigna/reasigna practicante vigente
  Activo --> Activo: Responsable o practicante asignado registra sesión
  Activo --> Cerrado: Responsable cierra con estado de catálogo
  Cerrado --> Activo: no existe flujo de reapertura expuesto
```

- La creación pública de reserva crea el expediente en estado de catálogo `Activo`, con estado operativo `EstadoCaso.ACTIVO`.
- La asignación valida rol de Practicante vigente en el servicio y disponibilidad para las citas asociadas. La operación actualiza las citas futuras dentro de una transacción con candado por expediente y registra la acción en `AccountActivity`. Si ya hay practicante asignado, la UI pide confirmación explícita antes de enviar `confirmar_reasignacion`.
- La asistencia solo la registra Responsable vigente del servicio y solo después de la hora de inicio. No asistió no habilita sesión: `createSesion` solo acepta reservas `ASISTIO` o `ATENDIDA`.
- La sesión acepta tipo de atención activo, valida expediente abierto y rol/relación del profesional. El correlativo se calcula bajo candado transaccional por expediente y existe restricción única por expediente-correlativo y por reserva. Se registra auditoría.
- El cierre es exclusivo del Responsable vigente, guarda estado de cierre activo del catálogo, conclusión/diagnóstico, derivaciones y fecha, bajo el mismo candado de sesión. Registra auditoría. No se encontró mutation de reapertura.

## Visibilidad y límites observados

- `expedientes` y `expediente` están expuestos a Responsable, Practicante, Coordinador y Administrador. Coordinador/Administrador consultan todos; Responsable queda limitado a sus servicios; Practicante queda limitado a sus casos asignados.
- Secretaria no está autorizada a consultar expediente/seguimiento por esos resolvers; sus pantallas son administrativas.
- La agenda semanal admite los cuatro roles anteriores. La consulta de sesiones aplica `assertCanViewCase` antes de retornar resultados.
- La asignación al practicante y la marcación de asistencia están limitadas por resolver al Responsable. El backend también verifica pertenencia al servicio en asignación/asistencia.
- La auditoría de asignación, asistencia, sesión y cierre usa `AccountActivity`; el historial de reasignaciones no es una entidad de historial específica ni se expone como timeline de usuario.

## Pendiente

No hay ejecución de tests/build en esta sesión: el shim de Node informa que no existe una versión activa (`nvm install`/`nvm use`). La prueba E2E depende además de base local de pruebas. No se aplicaron migraciones ni SQL a ninguna base.
