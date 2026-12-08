import { performance } from 'node:perf_hooks';

const { CI_QA_GRAPHQL, CI_QA_DOCUMENTOS, CI_QA_LOCAL_STRESS } = process.env;
const endpoint = new URL(CI_QA_GRAPHQL ?? 'http://127.0.0.1:3000/graphql');
const local = ['127.0.0.1', 'localhost', '[::1]'].includes(endpoint.hostname);
const documents = (CI_QA_DOCUMENTOS ?? '').split(',').filter(Boolean);
if (endpoint.username || endpoint.password || !local || documents.length < 20
    || documents.some((ci) => !/^\d{5,12}$/.test(ci))) {
  throw new Error('Usa un backend local y al menos 20 CI ficticios en CI_QA_DOCUMENTOS.');
}

/** Mide el tiempo completo de una petición sin registrar el carnet. */
async function measure(index) {
  const start = performance.now();
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query: 'query MedirCI($ci: String!) { personaPorCarnet(nro_documento: $ci) { esPaciente } }',
        variables: { ci: documents[index % documents.length] },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = await response.json();
    return { ms: performance.now() - start, ok: response.ok && !body.errors };
  } catch {
    return { ms: performance.now() - start, ok: false };
  }
}

/** Calcula percentiles de latencia y errores en un lote. */
async function run(concurrency, phase) {
  const results = await Promise.all(Array.from({ length: concurrency }, (_, index) => measure(index)));
  const times = results.map(({ ms }) => ms).sort((a, b) => a - b);
  const midpoint = Math.floor(times.length / 2);
  const median = times.length % 2 ? times[midpoint] : (times[midpoint - 1] + times[midpoint]) / 2;
  console.log(JSON.stringify({
    phase, concurrency, medianMs: Math.round(median),
    p95Ms: Math.round(times[Math.ceil(times.length * 0.95) - 1]),
    errors: results.filter(({ ok }) => !ok).length,
  }));
}

await run(1, 'primera petición');
await run(20, 'caliente');
if (CI_QA_LOCAL_STRESS === '1') {
  for (const concurrency of [40, 60, 80, 100]) await run(concurrency, 'estrés local');
  await run(20, 'recuperación');
}
