# Punto de control: desarrollo → main

## Descripción propuesta del PR

Consolida el flujo de reservas y registro de pago; agrega responsables por servicio, catálogo de estados y transiciones de atención/sesión; refuerza validación, permisos y auditoría; incorpora documentación de calidad, BDD y rendimiento local.

## Validación local (2026-12-08)

- Backend: 99/99 unit tests; build correcto; lint exit 0 con warnings.
- E2E: 46/46 (8 archivos) contra `127.0.0.1`, DB local `servicioIIIPP`.
- Cucumber: 11/11 escenarios y 33/33 pasos; reporte en `docs/calidad/reportes/`.
- Frontend: build Nuxt/Nitro correcto; validadores 3/3.
- Rendimiento local de lecturas: p95 47.47 ms a 20 conexiones/5 min y cero errores. A 200 conexiones el p95 llegó a 1,043.70 ms; al bajar a 10 conexiones se recuperó a 40.55 ms. No son mediciones de Vercel/Neon ni flujos mutables completos.
- `git diff --check` pasó. `.env`, `node_modules`, `dist` y cobertura no fueron incluidos.

## Estado Git y despliegue

Commit local creado en `desarrollo`: `f771a29` (`Completa reservas, responsables y pruebas de calidad`). El árbol de trabajo está limpio. El push a `origin/desarrollo` fue rechazado por revisión automática: no verificó la propiedad/confiabilidad del remoto y advirtió que se enviaría el repositorio completo. El commit permanece local; las pruebas no se ejecutaron en un entorno remoto de Preview.

No se modificó ni desplegó producción y no se aplicó SQL a Neon.

## Pendiente para probar en entorno Preview

1. Verificar propietario y destino de `origin/desarrollo`, después subir `f771a29` mediante un flujo aprobado.
2. Confirmar que el ambiente `pruebas` usa una base aislada, respaldarla y aplicar únicamente las migraciones E2/E3 revisadas:
   - `ser-back/src/database/migrations/1796688000000-reservas-pagos-manual.ts`
   - `ser-back/src/database/migrations/1796774400000-agenda-responsable-vigente.ts`
3. Correr `/health`, E2E y Cucumber sobre Preview; documentar diferencias de esquema y confirmar reversión.

## Diferencias/riesgos y tareas pendientes

- La cobertura global de líneas es 25.68%, debajo del objetivo de 70%; solo `EstadoService` llega al umbral entre los módulos medidos.
- Browser/axe, todos los formularios campo por campo, prueba de DB caída, respaldo/restauración, `EXPLAIN ANALYZE`, arranque frío y límites concretos de los planes Neon/Vercel no quedaron verificados.
- El limitador de verificación de CI es en memoria por instancia. El benchmark local usa health y catálogo público, sin mutaciones.
- TypeDoc no pudo instalarse porque el registry npm no respondió; script `docs:api` queda pendiente.
- npm reportó 21 vulnerabilidades en el árbol instalado. El endpoint de `npm audit` no respondió para confirmar severidad/rutas actualizadas.
- Lint termina correctamente, pero conserva warnings; E2E emitió advertencias deprecadas por consultas PostgreSQL concurrentes.
- El índice único parcial de responsable por servicio y el esquema real de Preview deben confirmarse con una conexión de pruebas aislada.

## Reversión

Para el código, revertir `f771a29` en la rama de desarrollo. Para base de Preview, usar las migraciones `down` solo después de comprobar dependencias; al ser cambios aditivos, conservar columnas/datos existentes. Respaldar antes de aplicar cualquier SQL remoto. No aplicar producción en este punto de control.

La producción requiere revisión del PR y el mensaje explícito **«OK producción»** antes de cualquier cambio.
