import { Inject, forwardRef } from '@nestjs/common';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { EstadoService } from '../../seguridad/estado/estado.service.js';
import { Estado } from '../../seguridad/estado/entities/estado.entity.js';
import { AccountActivity } from '../../seguridad/usuario/entities/account-activity.entity.js';
import { ServicioPersonal } from '../servicio_personal/entities/servicio_personal.entity.js';
import { Servicio } from '../servicio/entities/servicio.entity.js';
import { Reserva } from './entities/reserva.entity.js';
import { Cita } from './entities/cita.entity.js';
import { Pago } from './entities/pago.entity.js';
import { Expediente } from './entities/expediente.entity.js';
import { Reagendamiento } from './entities/reagendamiento.entity.js';
import { EstadoPago, EstadoReserva, ResultadoReagendamiento } from './atencion.enums.js';
import { ReagendarCitaInput } from './dto/atencion.input.js';
import { CambiarEstadoGestionInput, RegistrarPagoManualInput } from './dto/atencion.input.js';
import { AtencionService } from './atencion.service.js';
import { appointmentHasStarted, isConfirmedForAttendance } from './citas-rules.js';
import { NotificacionesService } from '../../seguridad/notificaciones/notificaciones.service.js';

@Injectable()
export class CitasService {
  constructor(
    @InjectDataSource('services') private readonly db: DataSource,
    private readonly estados: EstadoService,
    @Inject(forwardRef(() => AtencionService)) private readonly atencion: Pick<AtencionService, 'disponibilidadConManager' | 'ensureExpedienteForPaidReservation'>,
    private readonly notificaciones: NotificacionesService,
  ) {}

  /**
   * Emite el aviso de una cita con los únicos datos permitidos.
   * @param manager Entrada con la transacción de la cita.
   * @param cita Entrada con la cita relacionada.
   * @param evento Entrada con el tipo de evento.
   * @param destinatarios Entrada con los usuarios calculados.
   * @param aviso Entrada con el título, ruta, actor y clave del evento.
   * @returns Salida al terminar la emisión.
   */
  private async notificarCita(
    manager: EntityManager,
    cita: Cita,
    evento: string,
    destinatarios: string[],
    aviso: { titulo: string; enlace: string; actorId: string; claveOrigen: string },
  ): Promise<void> {
    const [expediente, servicio] = await Promise.all([
      manager.getRepository(Expediente).findOneBy({ id: cita.id_expediente }),
      manager.getRepository(Servicio).findOneBy({ id: cita.id_servicio }),
    ]);
    const mensaje = [expediente?.codigo_caso, servicio?.servicio, `${cita.fecha} ${cita.hora_inicio.slice(0, 5)}`]
      .filter(Boolean).join(' · ');
    await this.notificaciones.notificar(evento, destinatarios, { ...aviso, mensaje }, manager);
  }

  private async audit(manager: EntityManager, actor: string, accion: string, datos: Record<string, unknown>) {
    await manager.getRepository(AccountActivity).save({ id: randomUUID(), id_usuario: actor, id_actor: actor, accion, datos, fecha: new Date() });
  }

  private async authorize(cita: Cita, actor: string, roles: string[], assignment = false, manager: EntityManager = this.db.manager) {
    const elevated = roles.some(r => ['administrador', 'coordinador'].includes(r.toLocaleLowerCase()));
    if (assignment && roles.some(r => r.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('responsable'))) {
      const responsible = await manager.getRepository(ServicioPersonal).createQueryBuilder('a')
        .innerJoin('a.rol', 'r').innerJoin('a.usuario', 'u')
        .where('a.id_servicio = :service AND a.id_usuario = :actor AND a.id_estado = 1 AND r.id_estado = 1 AND u.id_estado = 1 AND u._deleted_at IS NULL', { service: cita.id_servicio, actor })
        .andWhere("LOWER(r.descripcion) LIKE '%responsable%'")
        .andWhere('a.fecha_inicio <= :fecha AND (a.fecha_fin IS NULL OR a.fecha_fin >= :fecha)', { fecha: cita.fecha })
        .getExists();
      if (responsible) return;
    }
    if (!elevated && cita.id_responsable !== actor && (assignment || cita.id_practicante !== actor)) {
      throw new ForbiddenException('No tiene permiso sobre esta cita');
    }
  }

  private async isResponsibleForService(manager: EntityManager, serviceId: string, userId: string, date: string): Promise<boolean> {
    return manager.getRepository(ServicioPersonal).createQueryBuilder('a')
      .innerJoin('a.rol', 'r').innerJoin('a.usuario', 'u')
      .where('a.id_servicio = :serviceId AND a.id_usuario = :userId AND a.id_estado = 1 AND r.id_estado = 1 AND u.id_estado = 1 AND u._deleted_at IS NULL', { serviceId, userId })
      .andWhere("LOWER(r.descripcion) LIKE '%responsable%'")
      .andWhere('a.fecha_inicio <= :date AND (a.fecha_fin IS NULL OR a.fecha_fin >= :date)', { date })
      .getExists();
  }

  private async lock(manager: EntityManager, key: string) {
    await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [key]);
  }

  private async reservation(manager: EntityManager, id: string) {
    const reserva = await manager.getRepository(Reserva).findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
    if (!reserva) throw new NotFoundException('No existe la reserva');
    return reserva;
  }

  async pagosReserva(id: string) {
    return this.db.getRepository(Pago).find({ where: { id_reserva: id }, relations: { estado: true }, order: { fecha_inicio: 'DESC' } });
  }

  /** Registra el pago manual y agenda la reserva de forma atómica. */
  async registrarPagoManual(input: RegistrarPagoManualInput, actor: string) {
    const monto = Number(input.monto);
    if (!Number.isFinite(monto) || monto <= 0 || monto > 99999999.99) throw new BadRequestException('El monto debe ser mayor a cero');
    return this.db.transaction(async manager => {
      const reserva = await this.reservation(manager, input.id_reserva);
      if (reserva.estado_reserva !== EstadoReserva.RESERVADA || reserva.estado_pago === EstadoPago.PAGADO) {
        throw new BadRequestException('La reserva no admite registrar un pago');
      }
      await this.lock(manager, `reserva-${reserva.id_servicio}-${reserva.fecha}`);
      const responsable = await this.obtenerResponsable(manager, reserva.id_servicio, reserva.fecha);
      await this.lock(manager, `profesional-${responsable}-${reserva.fecha}`);
      const expediente = await this.atencion.ensureExpedienteForPaidReservation(manager, reserva, responsable);
      reserva.id_expediente = expediente.id;
      reserva.id_profesional = responsable;
      await this.validateSlot(manager, reserva, responsable, 60);
      const pagoRepository = manager.getRepository(Pago);
      const pago = await pagoRepository.createQueryBuilder('pago').setLock('pessimistic_write')
        .where('pago.id_reserva = :id', { id: reserva.id }).orderBy('pago.fecha_inicio', 'DESC').getOne();
      const now = new Date();
      const pagadoId = await this.estados.obtenerEstadoId('ESTADO_PAGO', 'PAGADO', manager);
      const savedPayment = await pagoRepository.save(pagoRepository.create({
        ...(pago ?? {}), id: pago?.id ?? randomUUID(), id_reserva: reserva.id, monto: input.monto,
        moneda: 'BOB', metodo_pago: 'MANUAL', id_estado: pagadoId,
        referencia_externa: input.referencia?.trim() || null,
        id_transaccion_proveedor: null,
        fecha_inicio: pago?.fecha_inicio ?? now,
        fecha_confirmacion: now,
        observacion: input.observacion?.trim() || null,
      }));
      const estadoReserva = await this.estados.obtenerEstadoId('ESTADO_RESERVA', 'PAGADA', manager);
      reserva.estado_pago = EstadoPago.PAGADO;
      reserva.estado_reserva = EstadoReserva.PAGADA;
      reserva.id_estado = estadoReserva;
      reserva.monto = input.monto;
      reserva.vence_pago = null;
      const cita = await manager.getRepository(Cita).save(manager.getRepository(Cita).create({
        id: randomUUID(), id_reserva: reserva.id, id_expediente: expediente.id, id_servicio: reserva.id_servicio,
        id_responsable: responsable, id_practicante: null, fecha: reserva.fecha, hora_inicio: reserva.hora_inicio, hora_fin: reserva.hora_fin,
        id_estado: await this.estados.obtenerEstadoId('ESTADO_CITA', 'AGENDADA', manager), motivo: reserva.motivo_consulta ?? expediente.motivo_consulta, fecha_creacion: now,
      }));
      await manager.save(reserva);
      expediente.id_responsable ??= responsable;
      await manager.save(expediente);
      await this.audit(manager, actor, 'REGISTRAR_PAGO_MANUAL', { id_pago: savedPayment.id, id_reserva: reserva.id, id_cita: cita.id, monto, referencia: savedPayment.referencia_externa, observacion: savedPayment.observacion });
      await this.notificarCita(manager, cita, 'cita_agendada', [responsable], {
        titulo: 'Paciente nuevo · Cita agendada', enlace: '/agenda/practicante', actorId: actor, claveOrigen: cita.id,
      });
      return pagoRepository.findOneOrFail({ where: { id: savedPayment.id }, relations: { estado: true } });
    });
  }

  /** Cambia un estado administrable y conserva actor, motivo y valores anterior/nuevo. */
  async cambiarEstadoGestion(input: CambiarEstadoGestionInput, actor: string) {
    if (!input.motivo.trim()) throw new BadRequestException('El motivo es obligatorio');
    return this.db.transaction(async manager => {
      const reserva = await this.reservation(manager, input.id_reserva);
      const estado = await manager.getRepository(Estado).findOneBy({ tipo: input.tipo_estado, codigo: input.codigo, id_estado: 1 });
      if (!estado) throw new BadRequestException('El estado seleccionado no pertenece al tipo indicado');
      const pagoRepository = manager.getRepository(Pago);
      const citaRepository = manager.getRepository(Cita);
      let anterior: string | null = null;
      let entityId: string | null = null;
      if (input.tipo_estado === 'ESTADO_RESERVA') {
        if (input.codigo === 'PAGADA') throw new BadRequestException('Use Registrar pago para marcar una reserva pagada');
        if (input.codigo === 'REAGENDADA') throw new BadRequestException('Use el flujo de reagendamiento para cambiar la fecha de una reserva');
        if (!['RESERVADA', 'CANCELADA', 'EXPIRADA'].includes(input.codigo)) throw new BadRequestException('La reserva no admite ese estado administrativo');
        if (input.codigo === 'RESERVADA' && reserva.estado_pago === EstadoPago.PAGADO) throw new BadRequestException('Una reserva pagada no puede volver a estado reservada');
        if (input.codigo === 'EXPIRADA' && reserva.estado_pago === EstadoPago.PAGADO) throw new BadRequestException('Una reserva pagada no puede expirar');
        anterior = reserva.estado_reserva;
        reserva.estado_reserva = ({ RESERVADA: EstadoReserva.RESERVADA, CANCELADA: EstadoReserva.CANCELADA, EXPIRADA: EstadoReserva.EXPIRADA } as const)[input.codigo as 'RESERVADA' | 'CANCELADA' | 'EXPIRADA'];
        reserva.id_estado = estado.id;
        reserva.vence_pago = null;
        await manager.save(reserva);
        const cita = await citaRepository.findOneBy({ id_reserva: reserva.id });
        if (cita && ['CANCELADA', 'EXPIRADA'].includes(input.codigo)) {
          cita.id_estado = await this.estados.obtenerEstadoId('ESTADO_CITA', 'CANCELADA', manager);
          await manager.save(cita); entityId = cita.id;
          await this.notificarCancelacion(manager, cita, actor);
        }
      } else if (input.tipo_estado === 'ESTADO_PAGO') {
        if (input.codigo === 'PAGADO') throw new BadRequestException('Use Registrar pago para confirmar el pago y agendar');
        if (!['PENDIENTE', 'NO_PAGADO'].includes(input.codigo)) throw new BadRequestException('El estado del pago no es administrable desde esta operación');
        if (reserva.estado_reserva !== EstadoReserva.RESERVADA) throw new BadRequestException('Solo una reserva sin pagar admite cambiar el estado de pago');
        const rows = await pagoRepository.find({ where: { id_reserva: reserva.id }, order: { fecha_inicio: 'DESC' }, take: 1, lock: { mode: 'pessimistic_write' } });
        let pago = rows[0];
        if (pago && pago.id_estado === await this.estados.obtenerEstadoId('ESTADO_PAGO', 'PAGADO', manager)) throw new BadRequestException('El pago ya fue confirmado');
        anterior = pago ? (await manager.getRepository(Estado).findOneBy({ id: pago.id_estado }))?.codigo ?? 'PENDIENTE' : 'SIN_PAGO';
        if (!pago) {
          const servicio = await manager.getRepository(Servicio).findOneBy({ id: reserva.id_servicio });
          const amount = servicio?.monto_base ?? '0.00';
          pago = pagoRepository.create({ id: randomUUID(), id_reserva: reserva.id, monto: amount, moneda: 'BOB', metodo_pago: 'MANUAL', id_estado: estado.id, referencia_externa: null, id_transaccion_proveedor: null, fecha_inicio: new Date(), fecha_confirmacion: null, observacion: null });
        } else { pago.id_estado = estado.id; pago.fecha_confirmacion = null; }
        const saved = await pagoRepository.save(pago); entityId = saved.id;
        reserva.estado_pago = input.codigo === 'PENDIENTE' ? EstadoPago.PENDIENTE : null;
        await manager.save(reserva);
      } else if (input.tipo_estado === 'ESTADO_CITA') {
        if (['ASISTIO', 'NO_ASISTIO'].includes(input.codigo)) throw new BadRequestException('La asistencia se registra con la operación de asistencia');
        if (input.codigo === 'REAGENDADA') throw new BadRequestException('Use el flujo de reagendamiento para cambiar la fecha');
        const cita = await citaRepository.findOne({ where: { id_reserva: reserva.id }, lock: { mode: 'pessimistic_write' } });
        if (!cita) throw new BadRequestException('La reserva aún no tiene una cita agendada');
        const current = await manager.getRepository(Estado).findOneBy({ id: cita.id_estado });
        anterior = current?.codigo ?? current?.descripcion ?? null;
        if (input.codigo === 'AGENDADA') {
          if (reserva.estado_pago !== EstadoPago.PAGADO) throw new BadRequestException('Solo una reserva pagada puede tener cita agendada');
          await this.lock(manager, `reserva-${reserva.id_servicio}-${reserva.fecha}`);
          await this.lock(manager, `profesional-${cita.id_responsable}-${reserva.fecha}`);
          await this.validateSlot(manager, reserva, cita.id_responsable, 60);
        } else if (input.codigo !== 'CANCELADA') throw new BadRequestException('La cita no admite ese estado administrativo');
        cita.id_estado = estado.id;
        await manager.save(cita); entityId = cita.id;
        if (input.codigo === 'CANCELADA') {
          await this.notificarCancelacion(manager, cita, actor);
          reserva.estado_reserva = EstadoReserva.CANCELADA;
          const cancelledReservation = await manager.getRepository(Estado).findOneBy({ tipo: 'ESTADO_RESERVA', codigo: 'CANCELADA' });
          if (cancelledReservation) reserva.id_estado = cancelledReservation.id;
          await manager.save(reserva);
        }
      } else throw new BadRequestException('Tipo de estado no reconocido');
      await this.audit(manager, actor, 'CAMBIAR_ESTADO_GESTION', { id_reserva: reserva.id, id_registro: entityId, tipo: input.tipo_estado, anterior, nuevo: input.codigo, motivo: input.motivo.trim(), fecha: new Date().toISOString() });
      return manager.getRepository(Reserva).findOneOrFail({ where: { id: reserva.id }, relations: { pagos: { estado: true }, estado: true } });
    });
  }

  async obtenerResponsable(manager: EntityManager, servicio: string, fecha: string) {
    const assignment = await manager.getRepository(ServicioPersonal).createQueryBuilder('a')
      .innerJoin('a.rol', 'r').innerJoin('a.usuario', 'u')
      .where('a.id_servicio = :servicio AND a.id_estado = 1 AND u.id_estado = 1 AND u._deleted_at IS NULL AND r.id_estado = 1', { servicio })
      .andWhere('a.fecha_inicio <= :fecha AND (a.fecha_fin IS NULL OR a.fecha_fin >= :fecha)', { fecha })
      .andWhere('LOWER(r.descripcion) LIKE :role', { role: '%responsable%' }).orderBy('a.fecha_inicio', 'DESC').getOne();
    if (!assignment) throw new BadRequestException('Este servicio aún no tiene un responsable asignado. Debe asignar un responsable desde el módulo Equipo de trabajo o crear uno nuevo allí.');
    return assignment.id_usuario;
  }

  private async validateSlot(manager: EntityManager, reserva: Reserva, profesional: string, minimumLeadMinutes = 0) {
    const slots = await this.atencion.disponibilidadConManager(manager, reserva.id_servicio, reserva.fecha, reserva.id, undefined, minimumLeadMinutes);
    if (!slots.some(s => s.hora_inicio === reserva.hora_inicio && s.hora_fin === reserva.hora_fin && s.id_profesional === profesional)) {
      throw new BadRequestException('No existe disponibilidad o capacidad para esta cita');
    }
  }

  /** Valida y registra la asignación en una transacción propia o compartida con el caso. */
  async asignarPracticante(id: string, practicante: string, actor: string, roles: string[], transaction?: EntityManager) {
    const save = async (manager: EntityManager) => {
      const cita = await this.cita(manager, id);
      await this.authorize(cita, actor, roles, true, manager);
      this.assertOpen(cita);
      await this.lock(manager, `profesional-${practicante}-${cita.fecha}`);
      await this.validatePractitioner(manager, cita, practicante);
      const anterior = cita.id_practicante;
      cita.id_practicante = practicante;
      await manager.update(Cita, cita.id, { id_practicante: practicante });
      await this.audit(manager, actor, 'ASIGNAR_PRACTICANTE', { id_cita: id, anterior, id_practicante: practicante, id_responsable: cita.id_responsable });
      if (anterior !== practicante) {
        await this.notificarCita(manager, cita, 'caso_asignado', [practicante], {
          titulo: 'Caso asignado', enlace: '/agenda/practicante', actorId: actor, claveOrigen: cita.id_expediente,
        });
      }
      return cita;
    };
    return transaction ? save(transaction) : this.db.transaction(save);
  }

  /** Lista practicantes que pueden atender todas las citas pendientes del caso. */
  async candidatosParaExpediente(id: string, actor: string, roles: string[]): Promise<Array<{ id: string; name: string }>> {
    const manager = this.db.manager;
    const citas = await manager.getRepository(Cita).createQueryBuilder('c')
      .innerJoin('c.estado', 'e')
      .where('c.id_expediente = :id', { id })
      .andWhere('e.descripcion IN (:...states)', { states: ['AGENDADA', 'REAGENDADA'] })
      .getMany();
    if (!citas.length) return [];
    for (const cita of citas) await this.authorize(cita, actor, roles, true, manager);
    const candidates = await manager.getRepository(ServicioPersonal).createQueryBuilder('a')
      .innerJoin('a.rol', 'r', 'r.id_estado = 1')
      .innerJoin('a.usuario', 'u', 'u.id_estado = 1 AND u._deleted_at IS NULL')
      .innerJoin('u.persona', 'p', 'p._deleted_at IS NULL')
      .select('DISTINCT u.id', 'id')
      .addSelect("concat_ws(' ', p.nombres, p.primer_apellido, p.segundo_apellido)", 'name')
      .where('a.id_servicio = :servicio AND a.id_estado = 1', { servicio: citas[0]!.id_servicio })
      .andWhere("LOWER(r.descripcion) LIKE '%practicante%'")
      .orderBy('name')
      .getRawMany<{ id: string; name: string }>();

    const available: typeof candidates = [];
    for (const candidate of candidates) {
      try {
        for (const cita of citas) await this.validatePractitioner(manager, cita, candidate.id);
        available.push(candidate);
      } catch (error) {
        if (!(error instanceof BadRequestException)) throw error;
      }
    }
    return available;
  }

  private async validatePractitioner(manager: EntityManager, cita: Cita, practicante: string) {
    const id = cita.id;
    const assignment = await manager.getRepository(ServicioPersonal).createQueryBuilder('a')
      .innerJoin('a.rol', 'r').innerJoin('a.usuario', 'u')
      .where('a.id_usuario = :practicante AND a.id_servicio = :servicio AND a.id_estado = 1 AND u.id_estado = 1 AND u._deleted_at IS NULL AND r.id_estado = 1', { practicante, servicio: cita.id_servicio })
      .andWhere('a.fecha_inicio <= :fecha AND (a.fecha_fin IS NULL OR a.fecha_fin >= :fecha)', { fecha: cita.fecha })
      .andWhere('LOWER(r.descripcion) LIKE :role', { role: '%practicante%' }).getOne();
    if (!assignment) throw new BadRequestException('Seleccione un practicante activo del servicio');
    const busy = await manager.getRepository(Cita).createQueryBuilder('c').innerJoin('c.estado', 'e')
      .where('c.id != :id AND c.fecha = :fecha AND c.hora_inicio < :fin AND c.hora_fin > :inicio', { id, fecha: cita.fecha, fin: cita.hora_fin, inicio: cita.hora_inicio })
      .andWhere('(c.id_practicante = :p OR c.id_responsable = :p)', { p: practicante })
      .andWhere('e.descripcion IN (:...states)', { states: ['AGENDADA', 'EN_ATENCION', 'REAGENDADA'] }).getExists();
    const reservations = await manager.getRepository(Reserva).createQueryBuilder('r')
      .where('r.id != :id AND r.id_profesional = :p AND r.fecha = :fecha AND r.hora_inicio < :fin AND r.hora_fin > :inicio', { id: cita.id_reserva, p: practicante, fecha: cita.fecha, fin: cita.hora_fin, inicio: cita.hora_inicio })
      .andWhere('r.estado_reserva IN (:...states)', { states: [EstadoReserva.RESERVADA, EstadoReserva.CONFIRMADA, EstadoReserva.PAGADA, EstadoReserva.REAGENDADA, EstadoReserva.PENDIENTE_PAGO] }).getExists();
    if (busy || reservations) throw new BadRequestException('El practicante tiene otra cita o reserva en ese intervalo');
    const blocks = await manager.query(`SELECT 1 FROM serviciosiiipp.bloque_agenda WHERE id_estado = 1 AND id_profesional = $1 AND fecha_inicio <= $2::date AND fecha_fin >= $2::date AND (hora_inicio IS NULL OR (hora_inicio < $3::time AND hora_fin > $4::time))`, [practicante, cita.fecha, cita.hora_fin, cita.hora_inicio]);
    if (blocks.length) throw new BadRequestException('El practicante tiene un bloqueo de agenda');
    const availability = await manager.query('SELECT hora_inicio::text, hora_fin::text FROM serviciosiiipp.disponibilidad WHERE id_usuario = $1 AND fecha = $2::date AND id_estado = 1', [practicante, cita.fecha]);
    if (!availability.some((a: { hora_inicio: string; hora_fin: string }) => a.hora_inicio <= cita.hora_inicio && a.hora_fin >= cita.hora_fin)) throw new BadRequestException('El practicante no tiene disponibilidad registrada');
  }

  private async cita(manager: EntityManager, id: string) {
    const cita = await manager.getRepository(Cita).findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
    if (!cita) throw new NotFoundException('No existe la cita');
    cita.estado = await manager.getRepository(Cita).createQueryBuilder('c').relation(Cita, 'estado').of(cita).loadOne() as Cita['estado'];
    return cita;
  }

  private assertOpen(cita: Cita) {
    if (!['AGENDADA', 'EN_ATENCION', 'REAGENDADA'].includes(cita.estado.descripcion)) throw new BadRequestException('La cita ya está finalizada');
  }

  async marcarAsistencia(id: string, asistio: boolean, actor: string, roles: string[]) {
    return this.db.transaction(async manager => {
      const cita = await this.cita(manager, id);
      const isResponsible = roles.some(role => role.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('responsable'));
      if (!isResponsible || !await this.isResponsibleForService(manager, cita.id_servicio, actor, cita.fecha)) {
        throw new ForbiddenException('Solo el responsable vigente del servicio puede registrar asistencia');
      }
      const appointmentState = (cita.estado.codigo ?? cita.estado.descripcion).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      if (!['AGENDADA', 'REAGENDADA'].includes(appointmentState)) throw new BadRequestException('La cita no está agendada para registrar asistencia');
      if (!appointmentHasStarted(cita.fecha, cita.hora_inicio)) throw new BadRequestException('Solo puede registrar asistencia después de la hora de la cita');
      const estado = asistio ? 'ASISTIO' : 'NO_ASISTIO';
      cita.id_estado = await this.estados.obtenerEstadoId('ESTADO_CITA', estado, manager);
      const reserva = await this.reservation(manager, cita.id_reserva);
      if (!isConfirmedForAttendance(reserva.estado_reserva)) {
        throw new BadRequestException('La reserva no está confirmada para registrar asistencia');
      }
      reserva.estado_reserva = asistio ? EstadoReserva.ASISTIO : EstadoReserva.NO_ASISTIO;
      if (!asistio) reserva.id_marcado_no_asistio_por = actor;
      await manager.save(reserva);
      await manager.save(Cita, { id: cita.id, id_estado: cita.id_estado });
      await this.audit(manager, actor, 'MARCAR_ASISTENCIA', { id_cita: id, asistio });
      if (!asistio) {
        const secretarias = await this.notificaciones.obtenerUsuariosPorRol('secretaria', manager);
        await this.notificarCita(manager, cita, 'no_asistio', secretarias, {
          titulo: 'Paciente no asistió', enlace: '/secretaria/reagendamientos', actorId: actor,
          claveOrigen: `${cita.id}:${cita.fecha}:${cita.hora_inicio}`,
        });
      }
      return manager.getRepository(Cita).findOneOrFail({ where: { id }, relations: { estado: true } });
    });
  }

  async reagendarCita(id: string, datos: ReagendarCitaInput, actor: string, roles: string[]) {
    if (!datos.motivo.trim() || datos.motivo.length > 300) throw new BadRequestException('Indique el motivo de reagendamiento');
    if (!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(datos.hora_inicio)) throw new BadRequestException('La hora debe tener el formato HH:mm o HH:mm:ss');
    return this.db.transaction(async manager => {
      const cita = await this.cita(manager, id);
      const estadoActual = cita.estado.codigo ?? cita.estado.descripcion.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, '_');
      const gestionaInasistencia = estadoActual === 'NO_ASISTIO' && roles.some((role) => role.trim().toLowerCase() === 'secretaria');
      if (!gestionaInasistencia) await this.authorize(cita, actor, roles);
      if (!['AGENDADA', 'NO_ASISTIO', 'REAGENDADA'].includes(estadoActual)) throw new BadRequestException('La cita no admite reagendamiento');
      const reserva = await this.reservation(manager, cita.id_reserva);
      await this.lock(manager, `reserva-${cita.id_servicio}-${datos.fecha}`);
      for (const p of [cita.id_responsable, cita.id_practicante].filter(Boolean).sort()) await this.lock(manager, `profesional-${p}-${datos.fecha}`);
      const slots = await this.atencion.disponibilidadConManager(manager, cita.id_servicio, datos.fecha, reserva.id, undefined, 60);
      const hora = datos.hora_inicio.length === 5 ? `${datos.hora_inicio}:00` : datos.hora_inicio;
      const slot = slots.find(s => s.hora_inicio === hora && s.id_profesional === cita.id_responsable);
      if (!slot) throw new BadRequestException('El nuevo horario no está disponible');
      if (cita.id_practicante) await this.validatePractitioner(manager, { ...cita, fecha: datos.fecha, hora_inicio: slot.hora_inicio, hora_fin: slot.hora_fin }, cita.id_practicante);
      const count = await manager.getRepository(Reagendamiento).countBy({ id_reserva: reserva.id });
      if (count >= 3) throw new BadRequestException('Se alcanzó el máximo de tres reagendamientos');
      await manager.getRepository(Reagendamiento).save({ id: randomUUID(), id_reserva: reserva.id, numero_reagendamiento: count + 1, motivo: datos.motivo.trim(), solicitado_por: actor, autorizado_por: actor, resultado: ResultadoReagendamiento.AUTORIZADO, fecha_anterior: cita.fecha, hora_anterior: cita.hora_inicio, fecha_nueva: datos.fecha, hora_nueva: slot.hora_inicio });
      reserva.fecha = datos.fecha; reserva.hora_inicio = slot.hora_inicio; reserva.hora_fin = slot.hora_fin;
      reserva.estado_reserva = EstadoReserva.REAGENDADA;
      await manager.save(reserva);
      await manager.update(Cita, id, { fecha: datos.fecha, hora_inicio: slot.hora_inicio, hora_fin: slot.hora_fin, id_estado: await this.estados.obtenerEstadoId('ESTADO_CITA', 'REAGENDADA', manager) });
      await this.audit(manager, actor, 'REAGENDAR_CITA', { id_cita: id, ...datos });
      await this.notificarCita(manager, { ...cita, fecha: datos.fecha, hora_inicio: slot.hora_inicio }, 'cita_reagendada',
        [cita.id_responsable, cita.id_practicante].filter((userId): userId is string => Boolean(userId)), {
          titulo: 'Cita reagendada', enlace: '/agenda/practicante', actorId: actor, claveOrigen: `${cita.id}:${count + 1}`,
        });
      return manager.getRepository(Cita).findOneOrFail({ where: { id }, relations: { estado: true } });
    });
  }

  /**
   * Informa la cancelación al equipo de la cita.
   * @param manager Entrada con la transacción.
   * @param cita Entrada con la cita cancelada.
   * @param actorId Entrada con quien cambió el estado.
   * @returns Salida cuando se registra el aviso.
   */
  private async notificarCancelacion(manager: EntityManager, cita: Cita, actorId: string): Promise<void> {
    await this.notificarCita(manager, cita, 'cita_cancelada',
      [cita.id_responsable, cita.id_practicante].filter((userId): userId is string => Boolean(userId)), {
        titulo: 'Cita cancelada', enlace: '/agenda/practicante', actorId, claveOrigen: cita.id,
      });
  }

  async agenda(actor: string, roles: string[]) {
    const query = this.db.getRepository(Cita).createQueryBuilder('c').leftJoinAndSelect('c.estado', 'estado')
      .leftJoinAndSelect('c.responsable', 'responsable').leftJoinAndSelect('c.practicante', 'practicante').leftJoinAndSelect('c.reserva', 'reserva').leftJoinAndSelect('reserva.expediente', 'expediente')
      .leftJoinAndSelect('expediente.persona', 'persona').leftJoinAndSelect('reserva.servicio', 'servicio')
      .where('expediente.deleted_at IS NULL').orderBy('c.fecha', 'DESC').addOrderBy('c.hora_inicio', 'ASC');
    if (!roles.some(r => /administrador|coordinador|secretaria/i.test(r))) query.andWhere('(c.id_responsable = :actor OR c.id_practicante = :actor)', { actor });
    return query.getMany();
  }
}
