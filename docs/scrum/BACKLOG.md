# Backlog de trabajo (continuación E3–E8)

## Product backlog

| ID | Historia | Criterio de aceptación | Escenario asociado |
|---|---|---|---|
| PB-E3-01 | Como Coordinador, quiero asignar un Responsable a cada servicio libre | Un servicio no admite dos responsables vigentes; una persona puede responsabilizar varios servicios | `responsable_por_servicio.feature` (pendiente de implementar Cucumber) |
| PB-E3-02 | Como Administrador, quiero mantener estados agrupados por tipo | Estados agrupados por `tipo`; estados en uso no se eliminan físicamente | `catalogo_estados.feature` (pendiente) |
| PB-E4-01 | Como Responsable, quiero asignar un caso a un practicante disponible | Validación de servicio/horario, confirmación explícita e historial auditado | `asignacion_practicante.feature` (pendiente) |
| PB-E4-02 | Como Responsable, quiero registrar asistencia, sesiones y cierre | Solo roles autorizados; no-show no crea sesión; correlativo serializado | `seguimiento.feature` (pendiente) |
| PB-E5-01 | Como equipo, quiero evidencias ISO 25010 y pruebas BDD | Métricas ejecutadas con entorno documentado; sin resultados inventados | `ser-back/test/bdd/features` (pendiente) |
| PB-E6-01 | Como equipo, quiero conocer límites de capacidad | Carga/estrés repetibles sobre base local de prueba | `docs/calidad/RENDIMIENTO.md` (pendiente de medición) |

## Sprint backlog de esta continuación

- [x] Documentar el flujo de seguimiento real.
- [x] Corregir autorización de asistencia/asignación y registrar auditoría de caso/sesión/cierre.
- [x] Eliminar `v-html` de mensajes comunes.
- [x] Documentar login e índice de funciones.
- [ ] Ejecutar build, lint, suite unitaria y E2E; Node sin versión activa.
- [ ] E5: instrumentar/pruebas browser, accesibilidad, Cucumber y formularios.
- [ ] E6: ejecutar benchmarks solo tras identificar y validar base local/pruebas.
- [ ] E7: completar modelos UWE y documentación por lotes.
- [ ] E8: commit/push y aplicación a base de pruebas pendiente de entorno y revisión del conjunto completo.

## Definición de terminado

Código revisado; build/lint/unit/E2E con resultados reproducibles; escenarios BDD enlazados; documentación consistente con implementación; cambios SQL revisados y aplicados solamente a base de pruebas; `git status` verificado sin secretos. El despliegue productivo requiere checkpoint explícito del usuario.

## Post-game E6

Después de las mediciones de carga, estrés y escalabilidad se revisan percentiles, errores, recuperación, consultas `EXPLAIN (ANALYZE, BUFFERS)`, decisiones de pool/conexiones y límites del proveedor; se registran hallazgos y acciones para el sprint siguiente. Aún sin resultados de E6.
## Trazabilidad E9

| ID | Caso de uso | Implementación | Evidencia |
|---|---|---|---|
| E9-01 | Avisar asignación, pago, derivación e inasistencia | `CitasService`, `AtencionService`, `NotificacionesService`, campana | E2E de citas y bandeja |
| E9-02 | Reservar y reagendar dentro del periodo | `periodo-atencion.ts`, `usePeriodoAtencion`, selectores de fecha | Unitarias, Cucumber y E2E de reserva |
| E9-03 | Impedir reserva en feriado o cierre | `bolivia-holidays.ts`, `bloque_agenda` | Unitarias, Cucumber y E2E C-15 |
| E9-04 | Editar mi contacto | `/user/cuenta`, `actualizarMiPerfil`, diálogo común | Validadores unitarios y revisión visual pendiente |
| E9-05 | Gestionar recursos por rol | `RolRecursoService`, `miMenu`, `RolSelect` | E2E GraphQL de cinco roles, duplicado, baja y reactivación |
| E9-06 | Administrar tipos de atención | `PARAMETRO.tipo_atencion`, CRUD, selector común | Cucumber, E2E de sesiones y auditoría |
