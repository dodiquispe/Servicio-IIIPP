import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { errorDatoPersona, hoyLaPaz } from './validacion-alta-persona.ts';

test('valida de 5 a 12 dígitos y conserva los ceros iniciales', () => {
  for (const ci of ['01234', '123456789012']) {
    assert.equal(errorDatoPersona('nro_documento', ci), undefined);
  }
  for (const ci of ['1234', '1234567890123', 'A1234', "1' OR 1=1 --", '<script>']) {
    assert.ok(errorDatoPersona('nro_documento', ci));
  }
});

test('valida correo y celular con ejemplos válidos y entradas inválidas', () => {
  assert.equal(errorDatoPersona('correo_personal', 'contacto@example.test'), undefined);
  assert.equal(errorDatoPersona('movil', '71234567'), undefined);
  for (const value of ['7123456', 'contacto@', "1' OR 1=1 --", '<script>']) {
    assert.ok(errorDatoPersona('correo_personal', value));
    assert.ok(errorDatoPersona('movil', value));
  }
});

test('aplica el cambio de fecha de La Paz y los límites de nacimiento', () => {
  const hoy = hoyLaPaz(new Date('2026-12-07T03:59:59Z'));
  assert.equal(hoy, '2026-12-06');
  assert.equal(errorDatoPersona('fecha_nacimiento', '1900-01-01', hoy), undefined);
  assert.equal(errorDatoPersona('fecha_nacimiento', '2026-12-05', hoy), undefined);
  for (const fecha of ['1899-12-31', '2026-02-29', hoy]) {
    assert.ok(errorDatoPersona('fecha_nacimiento', fecha, hoy));
  }
});
