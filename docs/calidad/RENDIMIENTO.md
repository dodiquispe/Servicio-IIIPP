# Rendimiento (E6)

## Alcance y entorno

Pruebas realizadas el 8 de diciembre de 2026 contra el backend local en loopback y PostgreSQL local de desarrollo. La herramienta fue `autocannon` (licencia MIT). Cada iteración consulta `GET /health` y el catálogo público GraphQL `serviciosDisponiblesReserva`. No se crearon reservas ni se usaron datos personales porque la base local es compartida.

Por lo tanto, estas mediciones no representan los flujos completos requeridos (verificación CI, disponibilidad, reserva, agenda protegida y administración), ni Vercel/Neon. Las conexiones simuladas son conexiones HTTP, no usuarios completos. Los planes y cuotas contratados de Neon/Vercel no se verificaron.

## Carga continua

| Escenario | Conexiones | Duración | Peticiones | Mediana (ms) | p95 (ms) | p99 (ms) | Errores / timeout / no-2xx |
|---|---:|---:|---:|---:|---:|---:|---:|
| Lecturas continuas | 20 | 300 s | 292,374 | 16.02 | 47.47 | 75.96 | 0 / 0 / 0 |

Para estas lecturas, cumplió los criterios propuestos (p95 <800 ms y 0% errores).

## Estrés escalonado y recuperación

Cada nivel duró 30 segundos; se probaron en orden 20, 50, 100 y 200 conexiones. La recuperación se midió a 10 conexiones durante 30 segundos, justo después de 200.

| Conexiones | Peticiones | Mediana (ms) | p95 (ms) | Errores / timeout / no-2xx |
|---:|---:|---:|---:|---:|
| 20 | 22,537 | 18.18 | 77.64 | 0 / 0 / 0 |
| 50 | 24,029 | 46.85 | 147.17 | 0 / 0 / 0 |
| 100 | 20,795 | 111.07 | 356.79 | 0 / 0 / 0 |
| 200 | 12,132 | 393.14 | 1,043.70 | 0 / 0 / 0 |
| Recuperación: 10 | 17,608 | 11.88 | 40.55 | 0 / 0 / 0 |

No se observó una falla HTTP; el umbral de latencia p95 se degradó a 200 conexiones. El descenso de peticiones completadas y el aumento de latencia señalan saturación/degradación del entorno, aunque esta prueba no identifica por sí sola el recurso limitante. Tras bajar a 10 conexiones, las lecturas volvieron por debajo de 800 ms p95.

## Curva de escalabilidad

Cada nivel duró 30 segundos de lecturas idénticas. La latencia creció con las conexiones, sin errores en los cuatro niveles.

| Conexiones | Peticiones | Mediana (ms) | p95 (ms) | Errores / timeout / no-2xx |
|---:|---:|---:|---:|---:|
| 10 | 21,339 | 9.36 | 38.99 | 0 / 0 / 0 |
| 25 | 26,205 | 22.90 | 71.43 | 0 / 0 / 0 |
| 50 | 37,811 | 32.18 | 83.19 | 0 / 0 / 0 |
| 100 | 35,218 | 68.38 | 168.86 | 0 / 0 / 0 |

```text
p95 (ms), serie escalabilidad
10 conexiones   38.99 | █████
25 conexiones   71.43 | █████████
50 conexiones   83.19 | ███████████
100 conexiones 168.86 | █████████████████████
```

## Cuello de botella, arranque y límites

| Medición | Resultado |
|---|---|
| `EXPLAIN (ANALYZE, BUFFERS)` para consultas principales | NO EJECUTADO; requiere una revisión separada de consultas/dataset y evidencia de planes. |
| Consultas lentas, N+1 e índices faltantes | NO DETERMINADO por esta carga; no se deben inferir de los dos endpoints observados. |
| Arranque en frío | NO EJECUTADO con repeticiones controladas. |
| Escalado Vercel frente al pool de Neon | No evaluado: medición local y planes/cuotas del proyecto sin verificar. |

Los archivos crudos están en `docs/calidad/reportes/performance-load.json`, `performance-local.json` (estrés y recuperación) y `performance-scale.json` (curva). `autocannon` usa licencia MIT: [repositorio oficial](https://github.com/mcollina/autocannon).
