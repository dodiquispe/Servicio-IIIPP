import { BadRequestException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { Parametro } from '../../public/parametros/entities/parametro.entity.js';

export const MENSAJE_FUERA_PERIODO = 'fecha: Los servicios atienden de febrero a mediados de diciembre';
const TIPOS_PERIODO = ['periodo_atencion_inicio', 'periodo_atencion_fin'] as const;

interface PeriodoAtencion {
  inicio: string;
  fin: string;
}

/**
 * Lee el periodo anual activo de PARAMETRO.
 * @param manager Entrada de acceso a datos.
 * @returns Salida con los límites inclusivos MM-DD.
 * @throws periodo_atencion_inicio y periodo_atencion_fin deben formar un rango anual válido.
 */
export async function obtenerPeriodoAtencion(manager: EntityManager): Promise<PeriodoAtencion> {
  const rows = await manager.getRepository(Parametro).createQueryBuilder('p')
    .where('p.tipo IN (:...tipos) AND p.id_estado = 1', { tipos: [...TIPOS_PERIODO] })
    .orderBy('p.id', 'ASC')
    .getMany();
  const starts = rows.filter((row) => row.tipo === TIPOS_PERIODO[0]);
  const ends = rows.filter((row) => row.tipo === TIPOS_PERIODO[1]);
  const inicio = starts[0]?.valor.trim() ?? '';
  const fin = ends[0]?.valor.trim() ?? '';
  if (starts.length !== 1 || ends.length !== 1 || !validarLimite(inicio) || !validarLimite(fin) || inicio > fin) {
    throw new BadRequestException('periodo_atencion_inicio y periodo_atencion_fin deben formar un rango anual válido');
  }
  return { inicio, fin };
}

/**
 * Comprueba un límite anual que debe existir todos los años.
 * @param value Entrada MM-DD.
 * @returns Salida verdadera para una fecha válida.
 */
function validarLimite(value: string): boolean {
  if (!/^\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`2001-${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(5, 10) === value;
}

/**
 * Comprueba que la fecha pertenece al intervalo inclusive del año.
 * @param fecha Entrada ISO con día calendario.
 * @param periodo Entrada con los límites MM-DD.
 * @returns Salida verdadera si la fecha está dentro.
 */
export function estaEnPeriodoAtencion(fecha: string, periodo: PeriodoAtencion): boolean {
  const day = fecha.slice(5, 10);
  return day >= periodo.inicio && day <= periodo.fin;
}

/**
 * Rechaza fechas fuera del periodo anual configurado.
 * @param manager Entrada de acceso a datos.
 * @param fecha Entrada ISO con día calendario.
 * @returns Salida al confirmar que la fecha está dentro.
 * @throws fecha: Los servicios atienden de febrero a mediados de diciembre.
 */
export async function exigirPeriodoAtencion(manager: EntityManager, fecha: string): Promise<void> {
  if (!estaEnPeriodoAtencion(fecha, await obtenerPeriodoAtencion(manager))) {
    throw new BadRequestException(MENSAJE_FUERA_PERIODO);
  }
}
