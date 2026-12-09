import { describe, expect, it } from 'vitest';
import { boliviaHoliday } from './bolivia-holidays.js';
import { estaEnPeriodoAtencion } from './periodo-atencion.js';

describe('Periodo de atención y feriados de La Paz', () => {
  const periodo = { inicio: '02-01', fin: '12-15' };

  it.each([
    ['2026-01-31', false], ['2026-02-01', true], ['2026-12-15', true],
    ['2026-12-16', false], ['2027-01-01', false], ['2027-02-01', true],
  ] as const)('evalúa %s con los límites inclusivos', (fecha, esperado) => {
    expect(estaEnPeriodoAtencion(fecha, periodo)).toBe(esperado);
  });

  it.each([
    ['2026-02-16', 'Carnaval'], ['2026-04-03', 'Viernes Santo'],
    ['2026-06-04', 'Corpus Christi'], ['2026-07-16', 'departamental de La Paz'],
    ['2027-02-09', 'Carnaval'], ['2027-03-26', 'Viernes Santo'],
    ['2027-05-27', 'Corpus Christi'], ['2027-07-16', 'departamental de La Paz'],
    ['2028-02-28', 'Carnaval'], ['2028-06-15', 'Corpus Christi'],
  ])('identifica %s mediante el calendario instalado', (fecha, nombre) => {
    expect(boliviaHoliday(fecha)).toContain(nombre);
  });
});
