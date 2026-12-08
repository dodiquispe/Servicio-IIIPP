import { ServiceUnavailableException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('reports application and database as healthy after SELECT 1 succeeds', async () => {
    const dataSource = { query: vi.fn().mockResolvedValue([{ '?column?': 1 }]) } as unknown as DataSource;
    await expect(new HealthController(dataSource).check()).resolves.toEqual({ app: 'ok', database: 'ok' });
  });

  it('returns 503 with a clear database status when the database is unavailable', async () => {
    const dataSource = { query: vi.fn().mockRejectedValue(new Error('connection unavailable')) } as unknown as DataSource;
    await expect(new HealthController(dataSource).check()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
