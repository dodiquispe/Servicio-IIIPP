import { ForbiddenException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { EstadoService } from '../../seguridad/estado/estado.service.js';
import { CitasService } from './citas.service.js';

/** Crea un servicio con citas agendadas y sin consultar PostgreSQL. */
function createService(citas: Array<{ id_responsable: string }>) {
  const builder = {
    innerJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    getMany: vi.fn().mockResolvedValue(citas),
    getExists: vi.fn().mockResolvedValue(false),
  };
  const getRepository = vi.fn().mockReturnValue({ createQueryBuilder: () => builder });
  const db = { manager: { getRepository } } as unknown as DataSource;
  const service = new CitasService(db, {} as EstadoService, {
    disponibilidadConManager: vi.fn(), ensureExpedienteForPaidReservation: vi.fn(),
  }, { notificar: vi.fn() } as unknown as import('../../seguridad/notificaciones/notificaciones.service.js').NotificacionesService);
  return { service, getRepository };
}

describe('Candidatos para asignación de un expediente', () => {
  it('rechaza al responsable ajeno antes de consultar el personal', async () => {
    const { service, getRepository } = createService([{ id_responsable: 'responsable-del-caso' }]);
    await expect(service.candidatosParaExpediente('caso', 'ajeno', ['Responsable'])).rejects.toBeInstanceOf(ForbiddenException);
    expect(getRepository).toHaveBeenCalledTimes(2);
  });

  it('devuelve una lista vacía para un caso sin citas agendadas', async () => {
    const { service, getRepository } = createService([]);
    await expect(service.candidatosParaExpediente('caso', 'responsable', ['Responsable'])).resolves.toEqual([]);
    expect(getRepository).toHaveBeenCalledTimes(1);
  });
});
