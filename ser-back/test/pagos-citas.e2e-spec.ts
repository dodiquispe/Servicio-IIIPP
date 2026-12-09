import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { randomInt, randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { AtencionService } from '../src/serviciosiiipp/atencion/atencion.service.js';
import { CitasService } from '../src/serviciosiiipp/atencion/citas.service.js';
import { EstadoService } from '../src/seguridad/estado/estado.service.js';
import { NotificacionesService } from '../src/seguridad/notificaciones/notificaciones.service.js';
import { EstadoReserva, ResultadoReagendamiento } from '../src/serviciosiiipp/atencion/atencion.enums.js';
import { Cita } from '../src/serviciosiiipp/atencion/entities/cita.entity.js';
import { Reserva } from '../src/serviciosiiipp/atencion/entities/reserva.entity.js';
import { Expediente } from '../src/serviciosiiipp/atencion/entities/expediente.entity.js';
import { Servicio } from '../src/serviciosiiipp/servicio/entities/servicio.entity.js';
import { ServicioPersonal } from '../src/serviciosiiipp/servicio_personal/entities/servicio_personal.entity.js';
import { Usuario } from '../src/seguridad/usuario/entities/usuario.entity.js';
import { Rol } from '../src/seguridad/rol/entities/rol.entity.js';
import { Parametro } from '../src/public/parametros/entities/parametro.entity.js';
import { Horario } from '../src/serviciosiiipp/horario/entities/horario.entity.js';
import { Disponibilidad } from '../src/serviciosiiipp/disponibilidad/entities/disponibilidad.entity.js';
import { PersonaService } from '../src/seguridad/persona/persona.service.js';
import { Persona } from '../src/seguridad/persona/entities/persona.entity.js';
import { InstitucionReferencia } from '../src/serviciosiiipp/institucion-referencia/entities/institucion-referencia.entity.js';

describe('Admisión, pagos y citas en PostgreSQL', () => {
  let app: INestApplication;
  let db: DataSource;
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    await app.init();
    db = app.get(getDataSourceToken('services'));
  }, 30_000);
  afterAll(async () => { await app?.close(); });

  it('confirma una sola vez, conserva responsables, valida cupo y asignación, registra asistencia, sesión y reagendamiento', async () => {
    const runner = db.createQueryRunner();
    await runner.connect();
    await runner.startTransaction();
    try {
      const manager = runner.manager;
      // Todos los registros de prueba y sus auditorías se revierten juntos.
      const scopedDb = Object.create(db) as DataSource;
      Object.assign(scopedDb, { manager, getRepository: manager.getRepository.bind(manager), query: manager.query.bind(manager), transaction: manager.transaction.bind(manager) });
      const atencion = Object.assign(Object.create(AtencionService.prototype), app.get(AtencionService)) as AtencionService;
      const replacements: Record<string, unknown> = { dataSource: scopedDb };
      for (const [field, original] of Object.entries(atencion)) {
        if (field.endsWith('Repository') && original && typeof original === 'object' && 'target' in original) {
          replacements[field] = manager.getRepository((original as { target: never }).target);
        }
      }
      Object.assign(atencion, replacements);
      const citas = new CitasService(scopedDb, app.get(EstadoService), atencion, new NotificacionesService(scopedDb));
      Object.assign(atencion, { citasService: citas });

      const users = await manager.getRepository(Usuario).find({ where: { id_estado: 1 }, take: 2 });
      expect(users.length).toBe(2);
      const responsable = users[0]!, practicante = users[1]!;
      const secretaria = randomUUID();
      await manager.query(
        "INSERT INTO seguridad.usuario(id,nombre_usuario,id_persona,contrasena,id_estado) VALUES ($1,$1,$2,'fixture',1)",
        [secretaria, responsable.id_persona],
      );
      await manager.query(`INSERT INTO seguridad.usuario_rol(id,id_usuario,id_rol,id_estado)
        SELECT $1,$2,id,1 FROM seguridad.rol WHERE lower(descripcion) = 'secretaria' AND id_estado = 1`,
      [randomUUID(), secretaria]);
      const patient = await responsable.persona;
      const roles = await manager.getRepository(Rol).findBy({ id_estado: 1 });
      const responsibleRole = roles.find(r => /responsable/i.test(r.descripcion))!;
      const practitionerRole = roles.find(r => /practicante/i.test(r.descripcion))!;
      expect(responsibleRole && practitionerRole).toBeTruthy();
      const service = await manager.getRepository(Servicio).save({ id: randomUUID(), servicio: `Prueba ${randomUUID()}`, descripcion: 'Fixture transaccional', capacidad_simultanea: 1, duracion_sesion_min: 60, id_estado: 1 });
      const [date] = await manager.query("SELECT (CURRENT_DATE + 365)::text AS fecha, CURRENT_DATE::text AS hoy");
      const genero = await manager.getRepository(Parametro).findOneByOrFail({ tipo: 'genero', id_estado: 1 });
      const personas = new PersonaService(manager.getRepository(Persona), manager.getRepository(InstitucionReferencia));
      const extension = await manager.getRepository(Parametro).findOneByOrFail({ tipo: 'extension', id_estado: 1 });
      const admissionInput = {
        nombres: 'Paciente', primer_apellido: 'Prueba', segundo_apellido: 'Local',
        nro_documento: String(randomInt(100_000_000_000, 1_000_000_000_000)), id_genero: genero.id,
        id_expedito: extension.id, fecha_nacimiento: '2000-01-01',
        procedencia: 'La Paz', movil: '71234567', correo_personal: 'paciente@example.test',
      };
      const admission = await personas.crearPersonaAlta(admissionInput);
      expect(admission.fecha_ingreso).toBe(date.hoy);
      expect((await personas.findOneByCarnet(admissionInput.nro_documento))?.id).toBe(admission.id);
      expect(admission.fecha_nacimiento).toBe(admissionInput.fecha_nacimiento);
      expect((await personas.crearPersonaAlta(admissionInput)).id).toBe(admission.id);
      const fecha = date.fecha as string;
      const days = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
      const day = await manager.getRepository(Parametro).save({ valor: days[new Date(`${fecha}T00:00:00Z`).getUTCDay()]!, tipo: 'dia_semana', id_estado: 1 });
      await manager.getRepository(Horario).save({ id_servicio: service.id, id_profesional: null, id_dia: day.id, hora_inicio: '09:00', hora_fin: '18:00', id_estado: 1 });
      for (const [user, role] of [[responsable, responsibleRole], [practicante, practitionerRole]]) {
        await manager.getRepository(ServicioPersonal).save({ id: randomUUID(), id_servicio: service.id, id_usuario: user!.id, id_rol: role!.id, fecha_inicio: date.hoy, fecha_fin: null, id_estado: 1 });
      }
      await manager.getRepository(Disponibilidad).save({ id: randomUUID(), id_usuario: practicante.id, fecha, hora_inicio: '09:00', hora_fin: '18:00', id_estado: 1 });
      const slots = await atencion.disponibilidad(service.id, fecha);
      expect(slots.length).toBeGreaterThan(1);
      const first = slots[0]!;
      const created = await atencion.createReservaPublica({ id_persona: patient.id, id_servicio: service.id, fecha, hora_inicio: first.hora_inicio, motivo_consulta: 'Prueba integral', nit_factura: '12345678', razon_social_factura: 'Paciente Prueba' });
      expect(created.expediente).toBeNull();
      expect(created.reserva.id_profesional).toBeNull();
      expect(created.reserva.nit_factura).toBe('12345678');
      expect(created.reserva.razon_social_factura).toBe('Paciente Prueba');
      const agendaPendiente = await atencion.findAgendaWeek(fecha, fecha, responsable.id, ['responsable']);
      expect(agendaPendiente.some(event => event.id === `reserva:${created.reserva.id}`)).toBe(false);
      const pago = await citas.registrarPagoManual({ id_reserva: created.reserva.id, monto: '100.00', referencia: 'REF-PRUEBA', observacion: 'Pago manual' }, responsable.id);
      expect(pago.estado.descripcion).toBe('PAGADO');
      expect(pago.metodo_pago).toBe('MANUAL');
      expect(pago.fecha_confirmacion).toBeInstanceOf(Date);
      expect(pago.referencia_externa).toBe('REF-PRUEBA');
      expect(pago.observacion).toBe('Pago manual');
      expect((await manager.getRepository(Reserva).findOneByOrFail({ id: created.reserva.id })).estado_reserva).toBe(EstadoReserva.PAGADA);
      await expect(citas.registrarPagoManual({ id_reserva: created.reserva.id, monto: '100.00' }, responsable.id)).rejects.toThrow();
      const cita = await manager.getRepository(Cita).findOneOrFail({ where: { id_reserva: created.reserva.id }, relations: { estado: true } });
      expect(cita.estado.descripcion).toBe('AGENDADA');
      const agendaPagada = await atencion.findAgendaWeek(fecha, fecha, responsable.id, ['responsable']);
      expect(agendaPagada).toEqual(expect.arrayContaining([expect.objectContaining({ id: `reserva:${created.reserva.id}`, id_servicio: service.id, id_responsable: responsable.id, estado: 'AGENDADA' })]));
      expect(cita.id_practicante).toBeNull();
      expect((await atencion.disponibilidad(service.id, fecha)).some(s => s.hora_inicio === first.hora_inicio)).toBe(false);
      await expect(citas.asignarPracticante(cita.id, practicante.id, 'otro', ['responsable'])).rejects.toThrow();
      await citas.asignarPracticante(cita.id, practicante.id, responsable.id, ['responsable']);
      const avisos = await manager.query(
        'SELECT evento, id_usuario FROM seguridad.notificacion WHERE clave_origen IN ($1, $2) ORDER BY evento',
        [cita.id, cita.id_expediente],
      );
      expect(avisos).toEqual([
        { evento: 'caso_asignado', id_usuario: practicante.id },
        { evento: 'cita_agendada', id_usuario: responsable.id },
      ]);
      expect(await atencion.findAgendaWeek(fecha, fecha, practicante.id, ['practicante'])).toEqual(expect.arrayContaining([expect.objectContaining({ id: `reserva:${created.reserva.id}`, id_profesional: practicante.id, id_responsable: responsable.id, estado: 'AGENDADA' })]));
      const assigned = await manager.getRepository(Cita).findOneByOrFail({ id: cita.id });
      const expediente = await manager.getRepository(Expediente).findOneByOrFail({ id: cita.id_expediente });
      expect(assigned.id_responsable).toBe(responsable.id);
      expect(expediente.id_responsable).toBe(responsable.id);
      expect(expediente.id_profesional).toBe(responsable.id);
      await citas.reagendarCita(cita.id, { fecha, hora_inicio: slots[1]!.hora_inicio, motivo: 'Cambio de horario' }, responsable.id, ['responsable']);
      // Mover solamente el fixture al día actual permite probar la regla de asistencia sin cambiar el reloj.
      await manager.update(Cita, cita.id, { fecha: date.hoy });
      await manager.update(Reserva, created.reserva.id, { fecha: date.hoy });
      const attended = await citas.marcarAsistencia(cita.id, true, responsable.id, ['responsable']);
      expect(attended.estado.codigo).toBe('ASISTIO');
      const tipoInactivo = await manager.getRepository(Parametro).save({ valor: 'Tipo inactivo de prueba', tipo: 'tipo_atencion', id_estado: 2 });
      await expect(atencion.createSesion({ id_expediente: expediente.id, id_reserva: created.reserva.id, fecha_sesion: date.hoy, id_tipo_atencion: tipoInactivo.id, accion_realizada: 'Sesión de prueba', id_registrado_por: practicante.id }, ['practicante'])).rejects.toThrow('no está activo');
      const tipo = await manager.getRepository(Parametro).findOneByOrFail({ tipo: 'tipo_atencion', id_estado: 1 });
      const session = await atencion.createSesion({ id_expediente: expediente.id, id_reserva: created.reserva.id, fecha_sesion: date.hoy, id_tipo_atencion: tipo.id, accion_realizada: 'Sesión de prueba', id_registrado_por: practicante.id }, ['practicante']);
      expect(session.id_profesional).toBe(practicante.id);
      await expect(citas.marcarAsistencia(cita.id, false, practicante.id, ['practicante'])).rejects.toThrow();
      const agendada = await app.get(EstadoService).obtenerEstadoId('ESTADO_CITA', 'AGENDADA', manager);
      await manager.update(Cita, cita.id, { id_estado: agendada });
      await manager.update(Reserva, created.reserva.id, { estado_reserva: EstadoReserva.PAGADA });
      const missed = await citas.marcarAsistencia(cita.id, false, responsable.id, ['responsable']);
      expect(await manager.query(
        "SELECT id_usuario FROM seguridad.notificacion WHERE evento = 'no_asistio' AND clave_origen LIKE $1",
        [`${cita.id}:%`],
      )).toContainEqual({ id_usuario: secretaria });
      expect(missed.estado.codigo).toBe('NO_ASISTIO');
      expect((await manager.getRepository(Reserva).findOneByOrFail({ id: created.reserva.id })).estado_reserva).toBe(EstadoReserva.NO_ASISTIO);
      const authorizedRebooking = await atencion.createReagendamiento({
        id_reserva: created.reserva.id,
        motivo: 'Reagendamiento autorizado por Administración',
        solicitado_por: practicante.id,
        autorizado_por: responsable.id,
        resultado: ResultadoReagendamiento.AUTORIZADO,
        fecha_anterior: date.hoy,
        hora_anterior: slots[1]!.hora_inicio,
        fecha_nueva: fecha,
        hora_nueva: first.hora_inicio,
      }, ['administrador']);
      expect(authorizedRebooking.resultado).toBe(ResultadoReagendamiento.AUTORIZADO);
      await citas.cambiarEstadoGestion({ id_reserva: created.reserva.id, tipo_estado: 'ESTADO_RESERVA', codigo: 'CANCELADA', motivo: 'Cancelación de prueba' }, responsable.id);

      const second = await atencion.createReserva({ id_expediente: expediente.id, id_servicio: service.id, id_profesional: responsable.id, fecha, hora_inicio: first.hora_inicio });
      await citas.registrarPagoManual({ id_reserva: second.id, monto: '100.00' }, responsable.id);
      const withoutPractitioner = await manager.getRepository(Cita).findOneByOrFail({ id_reserva: second.id });
      expect(withoutPractitioner.id_practicante).toBeNull();
      await manager.update(Cita, withoutPractitioner.id, { fecha: date.hoy });
      await manager.update(Reserva, second.id, { fecha: date.hoy });
      await citas.marcarAsistencia(withoutPractitioner.id, true, responsable.id, ['responsable']);
      const responsibleSession = await atencion.createSesion({ id_expediente: expediente.id, id_reserva: second.id, fecha_sesion: date.hoy, id_tipo_atencion: tipo.id, accion_realizada: 'Sin practicante', id_registrado_por: responsable.id }, ['responsable']);
      expect(responsibleSession.id_profesional).toBe(responsable.id);
      await manager.update(Servicio, service.id, { capacidad_simultanea: 2 });
      await manager.getRepository(ServicioPersonal).save({ id: randomUUID(), id_servicio: service.id, id_usuario: practicante.id, id_rol: responsibleRole.id, fecha_inicio: date.hoy, fecha_fin: null, id_estado: 1 });
      await atencion.createReserva({ id_expediente: expediente.id, id_servicio: service.id, id_profesional: responsable.id, fecha, hora_inicio: first.hora_inicio });
      expect((await atencion.disponibilidad(service.id, fecha)).some(s => s.hora_inicio === first.hora_inicio && s.id_profesional === practicante.id)).toBe(true);
      const otherPatient = await practicante.persona;
      await atencion.createReservaPublica({ id_persona: otherPatient.id, id_servicio: service.id, fecha, hora_inicio: first.hora_inicio, motivo_consulta: 'Segundo cupo' });
      expect((await atencion.disponibilidad(service.id, fecha)).some(s => s.hora_inicio === first.hora_inicio)).toBe(false);
      await expect(atencion.createReserva({ id_expediente: expediente.id, id_servicio: service.id, id_profesional: responsable.id, fecha, hora_inicio: first.hora_inicio })).rejects.toThrow('disponible');
      const [audit] = await manager.query("SELECT COUNT(*)::int AS total FROM seguridad.account_activity WHERE datos->>'id_cita' = $1", [cita.id]);
      expect(audit.total).toBeGreaterThanOrEqual(4);

      const destino = await manager.getRepository(Servicio).save({
        id: randomUUID(), servicio: `Destino E9 ${randomUUID()}`, descripcion: 'Fixture de derivación',
        capacidad_simultanea: 1, duracion_sesion_min: 60, id_estado: 1,
      });
      await manager.getRepository(ServicioPersonal).save({
        id: randomUUID(), id_servicio: destino.id, id_usuario: practicante.id, id_rol: responsibleRole.id,
        fecha_inicio: date.hoy, fecha_fin: null, id_estado: 1,
      });
      const [derivado] = await manager.query(
        "SELECT id FROM seguridad.estado WHERE lower(descripcion) = 'derivado' AND lower(tipo) IN ('seguimiento','estado_caso') AND id_estado = 1 ORDER BY id",
      );
      await atencion.closeExpediente({
        id: expediente.id, cerrado_por: responsable.id, id_estado_caso: derivado.id,
        conclusion_diagnostico: 'Texto clínico de prueba', id_servicio_destino: destino.id,
      });
      const [avisoDerivacion] = await manager.query(
        "SELECT id_usuario, mensaje FROM seguridad.notificacion WHERE evento = 'caso_derivado' AND clave_origen = $1",
        [expediente.id],
      );
      expect(avisoDerivacion.id_usuario).toBe(practicante.id);
      expect(avisoDerivacion.mensaje).toContain(destino.servicio);
      expect(avisoDerivacion.mensaje).not.toContain('Texto clínico de prueba');
    } finally {
      await runner.rollbackTransaction();
      await runner.release();
    }
  }, 120_000);
});
