# Evidencia de calidad ISO/IEC 25010

## Adecuación funcional

| Cómo se implementó | Evidencia | Métrica | Resultado | Estado |
|---|---|---|---|---|
| Validador de CI y alta compartido por capa | `paciente.spec.ts`, `validacion-alta.spec.ts` | Casos límite | Ver suite | Ejecutado |
| Fecha nativa y mensajes por campo | `pages/reserva/admision.vue` | Alta en navegador | Pendiente | NO EJECUTADO |
| Edición de contacto con avisos comunes | `pages/user/cuenta.vue` | Guardado y rechazo | Pendiente | NO EJECUTADO |
| Recurso y retiro de disponibilidad | `seed.ts`, `disponibilidad.service.ts`, E2E PostgreSQL | Permisos y protección de cita | E2E aprobada; SQL verificado en `iiipp_pruebas` | Pasó |

## Eficiencia de desempeño

| Cómo se implementó | Evidencia | Métrica | Resultado | Estado |
|---|---|---|---|---|
| Lotes locales sin registrar el CI | `medir-ci.mjs` | Mediana, p95 y errores con 20 usuarios | Sin línea base ni comparación | NO EJECUTADO |
| Estrés local y recuperación | `CI_QA_LOCAL_STRESS=1` | Hasta 100 usuarios | Pendiente | NO EJECUTADO |

El análisis estático identifica dos viajes secuenciales a PostgreSQL y una búsqueda con `LOWER(BTRIM(nro_documento))`. La contribución de cada uno a la latencia queda por medir. El script mide HTTP y distingue la primera petición. La medición SQL y el arranque en frío de Vercel y Neon requieren instrumentación y un destino de pruebas identificado.

## Compatibilidad

| Cómo se implementó | Evidencia | Métrica | Resultado | Estado |
|---|---|---|---|---|
| Campos y selectores de Vuetify | Guion manual | Chromium, Firefox, WebKit y 360 px | Pendiente | NO EJECUTADO |

La agenda de responsables ya usa `VCalendar`. El lockfile fija Vuetify 4.2.4 con licencia MIT. La versión instalada ofrece vista semanal, eventos, clic sobre el intervalo y una propiedad `now` para aportar la hora civil. La integración de disponibilidad y citas en esa vista queda pendiente.

## Usabilidad y accesibilidad

| Cómo se implementó | Evidencia | Métrica | Resultado | Estado |
|---|---|---|---|---|
| Etiquetas, mensajes junto al campo y aviso compartido | CI, admisión y cuenta | Teclado, foco y contraste | Pendiente | NO EJECUTADO |
| Evaluación SUS | Plantilla de este documento | Diez respuestas por participante | Pendiente | NO EJECUTADO |

## Fiabilidad

| Cómo se implementó | Evidencia | Métrica | Resultado | Estado |
|---|---|---|---|---|
| Mensaje de reintento al fallar la consulta | `pages/index.vue` | Caída de base y recuperación | Pendiente | NO EJECUTADO |
| Verificación del despliegue | `/health` de pruebas | Estado HTTP | Sin destino confirmado | NO EJECUTADO |

## Seguridad

| Cómo se implementó | Evidencia | Métrica | Resultado | Estado |
|---|---|---|---|---|
| Validación numérica y respuesta reducida | `VerificarCarnetArgs`, `PersonaReservable` | Límites, inyección, campos expuestos | DTO cubierto. La reserva aún usa el ID de persona | Parcial |
| Guard, rol y actor del token para cuenta y disponibilidad | Resolutores existentes | Rechazo fuera del rol y propiedad | Pendiente | NO EJECUTADO |
| Límite de intentos y auditoría de enumeración | Pendiente | Ráfaga por IP y CI | Pendiente | NO EJECUTADO |
| TLS | Pruebas y PostgreSQL | HTTPS y TLS | Sin destino confirmado | NO EJECUTADO |

## Mantenibilidad

| Cómo se implementó | Evidencia | Métrica | Resultado | Estado |
|---|---|---|---|---|
| Validadores existentes, notificaciones de tablas y baja lógica | Validadores de persona, `useMessage`, `DisponibilidadService` | Revisión frente a Servicios | Se reutiliza la notificación y se completa la baja con control de cita. La agenda conserva operaciones especializadas | Parcial |
| Cobertura | Vitest | Objetivo ≥70 % en módulos tocados | Pendiente | NO EJECUTADO |

- Cuenta y retirada de disponibilidad reutilizan `useMessage`, que ya emplean `CrudTable` y `DialogCrearEditar`. Disponibilidad conserva `CommonCrudTable` y Cuenta usa densidad y espaciado de Vuetify.
- Disponibilidad conserva la estructura de resolver, servicio, DTO y entidad y obtiene el actor del token. Su operación desactiva con estado 2 y registra actor y fecha de modificación. Servicios usa estado 3 para su operación de eliminación. La verificación de persona conserva el acceso público requerido por la admisión.

## Portabilidad

| Cómo se implementó | Evidencia | Métrica | Resultado | Estado |
|---|---|---|---|---|
| Seed y SQL repetible | `mi-disponibilidad.sql`, `seed.ts` | Dos ejecuciones idempotentes | SQL aplicado dos veces; Responsable y Practicante tienen `/agenda/disponibilidad`, Responsable y Coordinador tienen `/asignacion` | Pasó |
| Arranque local | Docker Compose | Backend y PostgreSQL disponibles | Docker Engine inaccesible en esta sesión | NO EJECUTADO |

## Trazabilidad y guion manual

| ID | Característica ISO 25010 | Caso | Esperado | Obtenido | Estado |
|---|---|---|---|---|---|
| CI-01 | Adecuación | Escribir o pegar CI, probar límites, letras e inyección | Solo 5–12 dígitos, ceros iniciales preservados | Validador cubierto. Pantalla pendiente | Parcial |
| CI-02 | Usabilidad | Enviar vacío y simular un fallo de red | Un aviso junto al campo | Pendiente | NO EJECUTADO |
| CI-03 | Desempeño | Lote antes y después, frío aparte | p95 en caliente <800 ms y cero errores | Sin mediciones | NO EJECUTADO |
| AL-01 | Adecuación | Elegir 1900-01-01, ayer y hoy | Acepta los dos primeros | Reglas de fecha cubiertas. Selector pendiente | Parcial |
| AL-02 | Usabilidad | Editar cada campo y enviar múltiples errores | Mensajes por campo y foco en el primero | Agregación en DTO cubierta. Pantalla pendiente | Parcial |
| AL-03 | Seguridad | Registrar correo inválido o con etiquetas | Rechazo de formato | Validador cubierto. API pendiente | Parcial |
| CU-01 | Usabilidad | Cambiar celular y correo a 360 px | Tarjeta compacta, toast y datos actualizados | Pendiente | NO EJECUTADO |
| CU-02 | Seguridad | Enviar celular corto y correo inválido por API | Rechazo y datos previos intactos | Pendiente | NO EJECUTADO |
| AG-01 | Adecuación | Iniciar sesión como responsable y practicante tras ejecutar seed | Responsable registra para su equipo. Practicante consulta | Control de mutaciones cubierto. Navegador y seed pendientes | Parcial |
| AG-02 | Adecuación | Crear, editar y quitar un bloque, probar festivo y fuera de horario | Solo horas autorizadas y aviso | Alta dentro del horario del servicio y retiro con confirmación. Edición, rango del catálogo y festivos pendientes | Parcial |
| AG-03 | Seguridad | Quitar un bloque con cita, asignar practicante ajeno o ocupado | Rechazo del backend | Permiso y asignación transaccional probados en PostgreSQL; rechazo de practicante ajeno/ocupado pendiente | Parcial |
| AG-04 | Adecuación | Reservar y revisar ambas agendas y los selectores por rol | Cita y disponibilidad semanales | E2E verificó las agendas de responsable y practicante; revisión del calendario y selectores en navegador pendiente | Parcial |
| SE-01 | Adecuación | Reserva, pago, expediente, asignación, asistencia, sesión y cierre | Estados y visibilidad correctos por rol | E2E cubrió admisión, reserva, pago, asignación, asistencia, sesión, reagendamiento y cancelación. Cierre/reapertura pendientes | Parcial |
| QA-01 | Mantenibilidad | Suite unitaria | Sin fallos | 88 de 88 en 13 archivos, incluidos los permisos de disponibilidad | Pasó |
| QA-02 | Compatibilidad | Compilación de NestJS | Código de salida 0 | Código 0 | Pasó |
| QA-03 | Mantenibilidad | Lint del backend | Código de salida 0 | Código 0, sin diagnósticos | Pasó |
| QA-04 | Fiabilidad | Suite E2E completa en `iiipp_pruebas` | Todas las pruebas ejecutadas y en verde | 44 aprobadas en 8 archivos; 1 omitida porque la base de pruebas no contiene cuentas inactivas | Pasó con una omisión de fixture |
| QA-05 | Adecuación | Validadores del frontend en Node | Formato de CI, celular, correo y fecha civil | 3 de 3 | Pasó |
| QA-06 | Compatibilidad | Compilación local de Nuxt | Código de salida 0 | Nitro y Nuxt generados correctamente tras permitir al empaquetador leer los metadatos locales. Despliegue Vercel pendiente | Pasó |
| QA-07 | Fiabilidad | Prueba HTTP contra el servidor local compilado | Inicio y admisión con HTTP 200 y agenda protegida | Inicio 200 con «Verificar carnet», admisión 200 con «Complemento (opcional)», disponibilidad 302 a login sin sesión | Pasó |
| QA-08 | Seguridad | Casos unitarios del selector de asignación | Rechazo del responsable ajeno antes de consultar personal y lista vacía sin citas | 2 de 2 en ejecución enfocada | Pasó |

Repite CI-01, AL-01 y AL-02 en Chromium, Firefox y WebKit. A 360 px, usa el tabulador desde el primer campo, comprueba la asociación de cada error y registra el foco y el contraste. En los casos de agenda, prueba también un turno fuera de 09:00–19:00 y un sábado después de las 11:00.

## Plantilla SUS

Marca de 1 (totalmente en desacuerdo) a 5 (totalmente de acuerdo).

1. Creo que usaría este sistema con frecuencia.
2. Encontré el sistema innecesariamente complejo.
3. Me pareció fácil de usar.
4. Creo que necesitaría apoyo técnico para usarlo.
5. Las funciones del sistema me parecieron bien integradas.
6. Encontré demasiadas inconsistencias en el sistema.
7. Imagino que la mayoría aprendería a usarlo rápidamente.
8. Encontré el sistema engorroso de usar.
9. Me sentí seguro al usarlo.
10. Tuve que aprender muchas cosas antes de poder usarlo.

| Tarea | Tiempo | Éxito | Errores |
|---|---|---|---|
| Verificar un CI ficticio | | | |
| Registrar un paciente ficticio | | | |
| Cambiar celular y correo | | | |

## Archivos de esta entrega

- `frontend/pages/index.vue`, `frontend/pages/reserva/admision.vue`, `frontend/pages/user/cuenta.vue`, `frontend/pages/agenda/disponibilidad.vue`.
- `frontend/utils/carnet.ts`, `frontend/utils/querys.graphql.ts`, `frontend/utils/validacion-alta-persona.ts`, `frontend/utils/validacion-alta-persona.test.mjs`.
- `ser-back/src/database/seed.ts`, `ser-back/src/schema.gql`.
- `ser-back/src/seguridad/persona/carnet.ts`, `ser-back/src/seguridad/persona/dto/alta-persona.input.ts`, `ser-back/src/seguridad/persona/dto/create-persona.input.ts`, `ser-back/src/seguridad/persona/persona.resolver.ts`, `ser-back/src/seguridad/persona/paciente.spec.ts`, `ser-back/src/seguridad/persona/validacion-alta.spec.ts`, `ser-back/src/seguridad/persona/validacion-alta.ts`.
- `ser-back/src/seguridad/usuario/usuario.service.ts`, `ser-back/src/serviciosiiipp/disponibilidad/disponibilidad.service.ts`.
- `ser-back/src/serviciosiiipp/disponibilidad/disponibilidad.resolver.ts`, `ser-back/src/serviciosiiipp/disponibilidad/disponibilidad.spec.ts`, `ser-back/src/serviciosiiipp/disponibilidad/dto/create-disponibilidad.input.ts`, `ser-back/src/serviciosiiipp/atencion/atencion.service.ts`.
- `frontend/pages/administracion/responsable.vue`, `frontend/pages/administracion/usuario/equipo-trabajo.vue`, `frontend/pages/pacientes/general.vue`.
- `frontend/pages/asignacion/index.vue`, `ser-back/src/serviciosiiipp/atencion/atencion.resolver.ts`, `ser-back/src/serviciosiiipp/atencion/citas.service.ts`, `ser-back/src/serviciosiiipp/atencion/asignacion-practicantes.spec.ts`.
- `ser-back/test/pagos-citas.e2e-spec.ts`, `ser-back/test/personal-servicio.e2e-spec.ts`.
- `ser-back/test/administracion.e2e-spec.ts`, `ser-back/test/global-search.e2e-spec.ts` reutilizan la configuración PostgreSQL del backend para reconocer el mismo destino y TLS que el resto de la suite.
- `LINEAMIENTOS_CODIGO.md`, `docs/ESTADOS_SEGUIMIENTO.md`, `docs/calidad/CALIDAD_ISO25010.md`, `docs/calidad/PR_DESARROLLO_MAIN.md`, `docs/calidad/medir-ci.mjs`, `docs/calidad/mi-disponibilidad.sql`.

## Actualización E3–E4 y alcance de esta revisión (2026-12-08)

| Característica | Cómo se implementó | Evidencia (archivo/prueba) | Métrica | Resultado | Estado |
|---|---|---|---|---|---|
| Adecuación funcional | Responsable por servicio, catálogo por `tipo`, asignación y flujo de seguimiento | `docs/FLUJO_RESPONSABLES_ESTADOS.md`, `docs/FLUJO_SEGUIMIENTO.md`, resolvers y servicios | Casos especificados frente a ejecución | Cambios hechos; la ejecución está bloqueada por Node sin versión activa | PARCIAL |
| Eficiencia | Se conserva el medidor HTTP previo | `docs/calidad/medir-ci.mjs` | Mediana/p95/errores | Esta continuación no ejecutó mediciones | NO EJECUTADO |
| Compatibilidad | Guion manual previo | Playwright no figura como dependencia del frontend | Chromium/Firefox/WebKit/móvil 360px | Pendiente navegador | NO EJECUTADO |
| Usabilidad y accesibilidad | Mensajes comunes ahora renderizan texto escapado con interpolación Vue | `frontend/components/app/{Message,Confirm,Alert}.vue` | axe-core, teclado, foco, contraste, SUS | No hay axe-core ni pruebas browser configuradas; plantilla SUS previa disponible | PARCIAL |
| Fiabilidad | `/health` consulta `SELECT 1`; cierre y sesiones comparten candado por expediente | `ser-back/src/health.controller.ts`, `atencion.service.ts` | Base caída y recuperación | No se ejecutó contra base caída; no se verificó restauración pg_dump | PARCIAL |
| Seguridad | Guardas de rol, pertenencia, transacciones/advisory locks, auditoría de acciones; texto seguro en componentes comunes | Resolver/servicios E3-E4; `frontend/components/app` | Matriz Rol×Operación y ataques | Identificados pendientes: helmet, límites GraphQL, rate limit distribuido, `v-html` en componentes externos al scope revisado deben volver a buscarse; CORS por allowlist desde env | PARCIAL |
| Mantenibilidad | Comentarios/índice y flujo de login inicial | `docs/FLUJO_LOGIN.md`, `docs/INDICE_FUNCIONES.md`, `LINEAMIENTOS_CODIGO.md` | lint, cobertura ≥70% en módulos tocados | Build/lint/cobertura no ejecutados en esta continuación | NO EJECUTADO |
| Portabilidad | Migraciones y scripts locales ya presentes | migraciones E2/E3; `docker-compose` por revisar | Levantamiento local reproducible | Node no activo; docker y base local no verificados ahora | NO EJECUTADO |

### Adecuación funcional: trazabilidad E3–E4

| Requisito | Escenario | Resultado de esta revisión |
|---|---|---|
| Un responsable en cada servicio; misma persona en varios servicios; baja y reasignación | `personal-servicio.e2e-spec.ts` | Escenario añadido previamente; no ejecutado en esta continuación |
| Catálogo de estados agrupado por tipo y baja lógica | revisión `EstadoService` y ruta `administracion/estados.vue` | Implementado; unit test no ejecutado ahora |
| Asignar/reasignar practicante con confirmación, disponibilidad y auditoría | `asignacion-practicantes.spec.ts`, `asignacion/index.vue` | Ajustado; pruebas no ejecutadas ahora |
| Asistencia solo Responsable tras hora de inicio | `citas-rules.spec.ts`, `CitasService.marcarAsistencia` | Ajustado; prueba no ejecutada ahora |
| Sesión por profesional asignado o Responsable; no-show bloqueado; correlativo único | `AtencionService.createSesion`, índices únicos de `Sesion` | Ajustado; prueba no ejecutada ahora |
| Cierre por Responsable con estado de catálogo y auditoría | `AtencionService.closeExpediente` | Ajustado; prueba no ejecutada ahora |
| Visibilidad por rol | resolvers de seguimiento y `assertCanViewCase` | Revisión estática; falta prueba completa de cada rol |

### Formularios y BDD

No se completó el inventario campo-por-campo de todos los formularios, ni se añadieron `@cucumber/cucumber`, features, pasos o reportes: este workspace requiere activar Node antes de modificar/instalar dependencias y ejecutar el harness. No se declara cobertura ni resultado de axe/browser para esta revisión. Los nombres y rutas de escenarios propuestos están en `docs/scrum/BACKLOG.md`.

## Resultados de ejecución para desarrollo (2026-12-08)

| Comando | Resultado |
|---|---|
| Backend unitarias (`npm run test -- --reporter=dot`) | 93/93 aprobadas; 14 archivos |
| Backend build (`npm run build`) | Salida 0 |
| Backend lint (`npm run lint`) | Salida 0; emite warnings existentes, sin fallar |
| E2E PostgreSQL local (`npm run test:e2e -- --reporter=dot --no-file-parallelism`) | 46/46 aprobadas; 8 archivos |
| Frontend validadores (`node --test utils/*.test.mjs`) | 3/3 aprobadas |
| Frontend Nuxt (`npm run build`) | Salida 0 con ejecución ampliada para lectura de enlaces locales |

E2E se ejecutó contra PostgreSQL local de desarrollo, comprobado en `127.0.0.1` y coincidente con el servicio PostgreSQL definido en `docker-compose.yml`. Se eliminaron del proceso `DATABASE_URL` y `DATABASE_URL_DIRECT`; no se conectó Neon ni producción. La inicialización de Nest aplicó/validó las migraciones pendientes localmente. BDD/Cucumber, axe, Playwright y cargas E6 aún no se ejecutaron.

## Cobertura backend (ejecución local)

| Alcance | Líneas | Ramas | Funciones | Resultado |
|---|---:|---:|---:|---|
| Backend completo | 25.68% | 21.82% | 15.08% | 93/93 tests, 14 archivos; debajo del objetivo ≥70% |
| `seguridad/estado/estado.service.ts` | 70.52% | 60.52% | 81.25% | Alcanza ≥70% en líneas |
| `serviciosiiipp/atencion/atencion.service.ts` | 15.18% | 18.65% | 16.94% | Debajo del objetivo |
| `serviciosiiipp/atencion/citas.service.ts` | 7.00% | 6.97% | 15.62% | Debajo del objetivo |
| `servicio_personal/servicio_personal.service.ts` | 0.52% | 0% | 0% | Debajo del objetivo |

La cobertura por endpoint y clase está en `ser-back/coverage/` (artefacto local ignorado por Git). Cucumber valida contratos de validadores, permisos y lectura de esquema, no ejecuta todos los recorridos de mutación; los E2E PostgreSQL cubren reserva/pago y asignación de responsable. Playwright/axe-core no están instalados; Chromium/Firefox/WebKit y accesibilidad quedan NO EJECUTADO con el guion manual en la sección anterior.

## BDD

`@cucumber/cucumber` 13.3.0 (MIT; repositorio oficial `cucumber/cucumber-js`) quedó instalado. `npm run test:bdd` pasó 11 escenarios, 33 pasos, 2 hooks. Reportes generados en `docs/calidad/reportes/cucumber.html` y `.json`. El hook bloquea URLs de base externas y exige host loopback y base igual a Compose.

## Actualización de evidencias — 2026-12-08

Esta sección prevalece sobre las anotaciones históricas que indicaban “no ejecutado” antes de continuar el trabajo.

| Característica | Evidencia reciente | Resultado / estado |
|---|---|---|
| Adecuación funcional | Unitarias backend, pruebas E2E PostgreSQL local y 11 escenarios BDD en español. | Backend unitario 99/99 tras ampliar pruebas; BDD 11/11. BDD cubre reglas/contratos y no representa todos los flujos de extremo a extremo. |
| Eficiencia | `docs/calidad/RENDIMIENTO.md` y crudos JSON. | Carga de lectura 20 conexiones/5 min: mediana 16.02 ms, p95 47.47 ms, 0 errores. Pruebas limitadas a health y catálogo público. |
| Compatibilidad | No hay Playwright ni navegadores configurados. | Chromium, Firefox, WebKit y viewport 360 px: NO EJECUTADO. Seguir el guion manual de este documento. |
| Usabilidad y accesibilidad | Mensajes comunes renderizan texto escapado; existe plantilla SUS. | axe-core, foco/teclado/contraste y prueba con usuarios: NO EJECUTADO. No se presenta una evaluación automática o humana como completada. |
| Fiabilidad | Endpoint `/health` probado con servicio y DB local activos. | Respuesta saludable confirmada. DB caída, despertar de Neon y restauración `pg_dump`: NO EJECUTADO. |
| Seguridad | Helmet; límite GraphQL de profundidad 10 y máximo 500 campos; límite local en memoria de 20 verificaciones de CI/IP/15 min; validaciones y controles de roles revisados en cambios asociados. | Defensas añadidas y pruebas unitarias relacionadas pasan. No equivale a auditoría exhaustiva: quedan pruebas activas de inyección/IDs ajenos/campos extra, matriz de todos los guards, HTTPS/TLS de despliegue, CORS exacto, bitácora de login fallido y limitación distribuida. |
| Formularios | No existe inventario validado de cada campo frontend/backend en esta ejecución. | Compleción campo por campo: PENDIENTE. No se afirma que todos marquen/exijan reglas coincidentes ni validación en vivo. |
| Mantenibilidad y portabilidad | Backend unit tests, build y lint ejecutados; cobertura en `ser-back/coverage/`. | 99/99 unitarias, build pasa, lint exit 0 con warnings. Cobertura global histórica 25.68% de líneas; meta 70% no alcanzada en módulos tocados salvo EstadoService. TypeDoc no instalado porque el registry npm no respondió. Compose no pudo verificarse porque Docker no estuvo accesible. |

### Resultado de E2E local

Las primeras repeticiones fallaron por entorno mal cargado (variables PostgreSQL heredadas y luego `JWT_SECRET` ausente), no por aserciones. La ejecución final cargó `.env` local sin imprimir secretos, eliminó `DATABASE_URL`/variables `PG*` heredadas y forzó/verificó `127.0.0.1`, base `servicioIIIPP` y usuario Compose: **46/46 pruebas, 8 archivos**. Aparecieron avisos deprecados por consultas PostgreSQL concurrentes. No se accedió a Neon ni producción.

### Límites y evidencia faltante

- El limitador de CI vive en memoria por proceso; no coordina varias instancias y no sustituye limitación distribuida para login.
- No se confirmó respaldo y restore, TLS/HTTPS desplegado, secretos ausentes del historial ni enmascarado efectivo de logs en todos los puntos.
- No se consultaron planes vigentes de Neon/Vercel. Los resultados locales no permiten afirmar escalabilidad del alojamiento.
- El rendimiento no ejercitó mutaciones ni una base aislada dedicada; no se insertó carga persistente en la base compartida de desarrollo.

## E9 · Reservas, cuenta y permisos

| Característica | Evidencia y alcance |
|---|---|
| Adecuación funcional | Periodo anual y feriados en reserva y reagendamiento. Bandeja autenticada, avisos transaccionales, derivación, CRUD de tipos de atención y permisos por rol. La trazabilidad está en el backlog. |
| Seguridad | Los avisos se consultan y marcan por usuario del token. El catálogo de tipos de atención y los cambios de permisos requieren Administrador. El texto de los avisos de caso usa solo código, servicio y fecha u hora. |
| Fiabilidad | Índice único por destinatario, evento y origen. Recordatorios evaluados en la consulta de bandeja y retención lógica. El bloqueo de login vigente conserva estado por proceso. |
| Usabilidad | La cuenta usa el diálogo y snackbar comunes. La barra actualiza la campana al enfocar y cada 60 segundos. La evaluación visual de 360 px y accesibilidad con navegador queda pendiente. |
| Portabilidad | PostgreSQL local separado para migración, SQL y pruebas. La verificación de Vercel y el despliegue dependen de confirmar proyectos, rama y variables de pruebas. |

Los resultados por caso y el inventario de cambios constan en el [informe E9](reportes/E9.md).
