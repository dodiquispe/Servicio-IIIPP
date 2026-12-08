import { BadRequestException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { Parametro } from '../../public/parametros/entities/parametro.entity.js';

import { reglasPersona } from './validacion-alta.js';

export const { min: ciMinLength, max: ciMaxLength, pattern: ciPattern } = reglasPersona.nro_documento;
export const ciLengthMessage = `El carnet debe tener entre ${ciMinLength} y ${ciMaxLength} dígitos`;
export const ciFormatMessage = 'El carnet solo admite dígitos';

/** Valida y normaliza el CI antes de utilizarlo en una consulta. */
export function validarCi(value: string | null | undefined): string {
  const ci = value;
  if (!ci) throw new BadRequestException('El carnet de identidad es obligatorio');
  if (ci.length < ciMinLength || ci.length > ciMaxLength) throw new BadRequestException(ciLengthMessage);
  if (!ciPattern.test(ci)) throw new BadRequestException(ciFormatMessage);
  return ci;
}

/** Comprueba que la extensión seleccionada pertenezca al catálogo activo. */
export async function validarExtension(
  manager: EntityManager,
  id: number | null | undefined,
  personalizada: string | null | undefined,
): Promise<void> {
  const message = 'Seleccione una extensión activa del catálogo';
  if (personalizada != null) throw new BadRequestException(message);
  if (id == null) return;
  const parametro = await manager.getRepository(Parametro).findOneBy({ id, id_estado: 1 });
  if (parametro?.tipo.trim().toLowerCase() !== 'extension') throw new BadRequestException(message);
}
