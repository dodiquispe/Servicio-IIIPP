import autocannon from 'autocannon';
import fs from 'node:fs/promises';
import path from 'node:path';

const target = process.env.PERF_TARGET ?? 'http://127.0.0.1:3000';
const parsed = new URL(target);
if (!['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) throw new Error('Performance runs are restricted to local loopback');
if (process.env.DATABASE_URL || process.env.DATABASE_URL_DIRECT) throw new Error('Remove remote database URL overrides before testing');
const mode = process.argv[2] ?? 'smoke';
const report = [];
function percentile(values, p) {
  if (!values.length) return null;
  const ordered = [...values].sort((a, b) => a - b);
  return ordered[Math.max(0, Math.ceil(p * ordered.length) - 1)];
}
const requests = [
  { method: 'GET', path: '/health' },
  { method: 'POST', path: '/graphql', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: '{ serviciosDisponiblesReserva { id nombre } }' }) },
];
async function run(connections, duration, label) {
  const responseTimes = [];
  const instance = autocannon({ url: target, connections, duration, pipelining: 1, requests });
  instance.on('response', (_client, _status, _bytes, responseTime) => responseTimes.push(responseTime));
  const result = await new Promise((resolve, reject) => {
    instance.once('done', resolve);
    instance.once('error', reject);
  });
  const row = {
    label, connections, duration_seconds: duration, requests: result.requests,
    latency_ms: { average: result.latency.average, median: percentile(responseTimes, 0.5), p95: percentile(responseTimes, 0.95), p99: percentile(responseTimes, 0.99) },
    errors: result.errors, timeouts: result.timeouts, non2xx: result.non2xx,
    throughput_bytes_sec: result.throughput.average,
  };
  report.push(row);
  console.log(JSON.stringify(row));
  return row;
}
if (mode === 'load') await run(20, 300, 'flujo_lectura_20vus_5min');
else if (mode === 'stress') {
  for (const users of [20, 50, 100, 200]) {
    const row = await run(users, 30, `estres_${users}`);
    if (row.errors || row.timeouts || row.non2xx) break;
  }
  await run(10, 30, 'recuperacion_10');
} else if (mode === 'scale') {
  for (const users of [10, 25, 50, 100]) await run(users, 30, `escala_${users}`);
} else if (mode === 'smoke') await run(1, 5, 'smoke_local_lectura');
else throw new Error('Use load, stress, scale, or smoke');
const out = path.resolve(`../docs/calidad/reportes/performance-${mode}.json`);
await fs.mkdir(path.dirname(out), { recursive: true });
await fs.writeFile(out, JSON.stringify({ target: 'loopback', mode, recorded_at: new Date().toISOString(), note: 'Solo lecturas /health y serviciosDisponiblesReserva; las mutaciones se omiten para no persistir reservas ficticias en la base local compartida.', runs: report }, null, 2));
