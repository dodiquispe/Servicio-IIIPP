import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { DataSource, Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { REQUIRED_ROLES_KEY } from '../../seguridad/auth/graphql-auth.decorator.js';
import { DisponibilidadResolver } from './disponibilidad.resolver.js';
import { DisponibilidadService } from './disponibilidad.service.js';
import type { Disponibilidad } from './entities/disponibilidad.entity.js';

const nextDay = { fecha: '2099-02-02', hora_inicio: '09:00', hora_fin: '10:00' };

describe('Gestión de disponibilidad por el responsable', () => {
  it('reserva ambas mutaciones al rol responsable', () => {
    const resolver = DisponibilidadResolver.prototype;
    for (const operation of ['guardarDisponibilidad', 'desactivarDisponibilidad']) {
      const handler = Object.getOwnPropertyDescriptor(resolver, operation)!.value as object;
      expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, handler)).toEqual(['responsable']);
    }
  });

  it('rechaza alta y consulta de un practicante fuera del equipo', async () => {
    const manager = { query: vi.fn().mockResolvedValue([]) };
    const service = new DisponibilidadService(
      {} as Repository<Disponibilidad>,
      { manager, transaction: (run: (value: typeof manager) => unknown) => run(manager) } as unknown as DataSource,
    );

    await expect(service.create(nextDay, 'responsable', 'ajeno')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.findForUser('responsable', 'ajeno')).rejects.toBeInstanceOf(ForbiddenException);
    expect(manager.query).toHaveBeenCalledTimes(2);
  });

  it('rechaza un bloque fuera del horario del servicio', async () => {
    const queryBuilder = {
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      getMany: vi.fn().mockResolvedValue([
        { tipo: 'periodo_atencion_inicio', valor: '02-01' },
        { tipo: 'periodo_atencion_fin', valor: '12-15' },
      ]),
    };
    const manager = {
      query: vi.fn().mockResolvedValueOnce([{ id_servicio: 'servicio' }]).mockResolvedValue([]),
      getRepository: vi.fn().mockReturnValue({ createQueryBuilder: () => queryBuilder }),
    };
    const service = new DisponibilidadService(
      {} as Repository<Disponibilidad>,
      { transaction: (run: (value: typeof manager) => unknown) => run(manager) } as unknown as DataSource,
    );

    await expect(service.create(nextDay, 'responsable', 'practicante')).rejects.toBeInstanceOf(BadRequestException);
    expect(manager.query.mock.calls[2]?.[1]).toEqual([['servicio'], 'practicante', 'lunes', '09:00', '10:00', nextDay.fecha]);
  });
});
