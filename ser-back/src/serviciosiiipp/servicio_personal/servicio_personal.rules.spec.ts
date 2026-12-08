import { describe, expect, it } from 'vitest';
import { REQUIRED_ROLES_KEY } from '../../seguridad/auth/graphql-auth.decorator.js';
import { hasRequiredRole } from '../../seguridad/auth/graphql-roles.guard.js';
import { EstadoResolver } from '../../seguridad/estado/estado.resolver.js';
import { ServicioPersonalResolver } from './servicio_personal.resolver.js';
import { AtencionResolver } from '../atencion/atencion.resolver.js';
import { CitasResolver } from '../atencion/citas.resolver.js';

describe('E3 role boundaries', () => {
  it('limits responsible-by-service lookup and assignment mutations to Coordinator/Admin', () => {
    const roles = ['administrador', 'coordinador'];
    for (const method of ['responsablesDisponibles', 'finalizarServicioPersonal'] as const) {
      expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, ServicioPersonalResolver.prototype[method])).toEqual(roles);
    }
    expect(hasRequiredRole(['secretaria'], roles)).toBe(false);
    expect(hasRequiredRole(['responsable'], roles)).toBe(false);
    expect(hasRequiredRole(['Coordinador'], roles)).toBe(true);
  });

  it('limits catalog state changes to Administrator', () => {
    for (const method of ['createEstado', 'updateEstado', 'removeEstado'] as const) {
      expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, EstadoResolver)).toEqual(['administrador']);
    }
    expect(hasRequiredRole(['coordinador'], ['administrador'])).toBe(false);
    expect(hasRequiredRole(['secretaria'], ['administrador'])).toBe(false);
  });

  it('limits case assignment, attendance, and closure to the responsible', () => {
    expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, AtencionResolver.prototype.asignarExpedientePracticante)).toEqual(['responsable']);
    expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, AtencionResolver.prototype.cerrarExpediente)).toEqual(['responsable']);
    expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, CitasResolver.prototype.marcarAsistencia)).toEqual(['responsable']);
    expect(hasRequiredRole(['practicante'], ['responsable'])).toBe(false);
    expect(hasRequiredRole(['secretaria'], ['responsable'])).toBe(false);
  });
});
