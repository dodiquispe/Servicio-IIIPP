import { REQUIRED_ROLES_KEY } from '../../seguridad/auth/graphql-auth.decorator.js';
import { hasRequiredRole } from '../../seguridad/auth/graphql-roles.guard.js';
import { CitasResolver } from './citas.resolver.js';
import { EstadoReserva } from './atencion.enums.js';
import { appointmentHasStarted, isConfirmedForAttendance } from './citas-rules.js';

describe('Citas role and attendance rules', () => {
  it('limits manual payment to Administrator', () => {
    const roles = Reflect.getMetadata(REQUIRED_ROLES_KEY, CitasResolver.prototype.registrarPagoManual);
    expect(roles).toEqual(['administrador']);
  });

  it('rejects manual payment for every non-administrator role', () => {
    for (const role of ['secretaria', 'coordinador', 'responsable', 'practicante']) {
      expect(hasRequiredRole([role], ['administrador'])).toBe(false);
    }
    expect(hasRequiredRole(['Administrador'], ['administrador'])).toBe(true);
    expect(hasRequiredRole(['subadministrador'], ['administrador'])).toBe(false);
  });

  it('allows only the administrator to change payment and administrative states', () => {
    expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, CitasResolver.prototype.cambiarEstadoGestion)).toEqual(['administrador']);
    expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, CitasResolver.prototype.registrarPagoManual)).toEqual(['administrador']);
    expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, CitasResolver.prototype.pagosReserva)).toEqual(['secretaria']);
    for (const role of ['secretaria', 'coordinador', 'responsable', 'practicante']) {
      expect(hasRequiredRole([role], ['administrador'])).toBe(false);
    }
  });

  it('limits attendance mutation to responsible only', () => {
    const roles = Reflect.getMetadata(REQUIRED_ROLES_KEY, CitasResolver.prototype.marcarAsistencia);
    expect(roles).toEqual(['responsable']);
  });

  it('allows attendance only for confirmed reservations', () => {
    expect(isConfirmedForAttendance(EstadoReserva.PAGADA)).toBe(true);
    expect(isConfirmedForAttendance(EstadoReserva.REAGENDADA)).toBe(true);
    expect(isConfirmedForAttendance(EstadoReserva.PENDIENTE_PAGO)).toBe(false);
    expect(isConfirmedForAttendance(EstadoReserva.CANCELADA)).toBe(false);
  });

  it('compares appointment time in La Paz time', () => {
    const now = new Date('2026-11-20T18:00:00.000Z'); // 14:00 in La Paz
    expect(appointmentHasStarted('2026-11-20', '13:00:00', now)).toBe(true);
    expect(appointmentHasStarted('2026-11-20', '14:00:00', now)).toBe(false);
    expect(appointmentHasStarted('2026-11-21', '09:00:00', now)).toBe(false);
  });
});
