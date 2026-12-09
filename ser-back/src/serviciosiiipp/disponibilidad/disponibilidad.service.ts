import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { DataSource, Repository, type EntityManager } from 'typeorm';
import { Cita } from '../atencion/entities/cita.entity.js';
import { exigirPeriodoAtencion } from '../atencion/periodo-atencion.js';
import { CreateDisponibilidadInput } from './dto/create-disponibilidad.input.js';
import { Disponibilidad } from './entities/disponibilidad.entity.js';

@Injectable()
export class DisponibilidadService {
  constructor(
    @InjectRepository(Disponibilidad, 'services')
    private readonly repository: Repository<Disponibilidad>,
    @InjectDataSource('services')
    private readonly dataSource: DataSource,
  ) {}

  /** Consulta los bloques propios o los de un practicante a cargo. */
  async findForUser(actorId: string, userId: string, desde?: string, hasta?: string): Promise<Disponibilidad[]> {
    if (actorId !== userId) await this.requireManagedServices(this.dataSource.manager, actorId, userId, boliviaDate(new Date()));
    const query = this.repository.createQueryBuilder('availability')
      .where('availability.id_usuario = :userId', { userId })
      .andWhere('availability.id_estado = 1');
    if (desde) query.andWhere('availability.fecha >= :desde', { desde });
    if (hasta) query.andWhere('availability.fecha <= :hasta', { hasta });
    return query.orderBy('availability.fecha', 'ASC').addOrderBy('availability.hora_inicio', 'ASC').getMany();
  }

  /**
   * Registra disponibilidad dentro del periodo y atribuye el alta al responsable.
   * @param input Entrada con fecha, horario y tipo de bloque.
   * @param actorId Entrada con el responsable autenticado.
   * @param userId Entrada con el profesional destinatario.
   * @returns Salida con la disponibilidad registrada.
   * @throws La hora final debe ser posterior a la inicial, la fecha es pasada o queda fuera del periodo.
   */
  async create(input: CreateDisponibilidadInput, actorId: string, userId: string): Promise<Disponibilidad> {
    if (toMinutes(input.hora_inicio) >= toMinutes(input.hora_fin)) {
      throw new BadRequestException('La hora final debe ser posterior a la inicial');
    }
    if (input.fecha < boliviaDate(new Date())) {
      throw new BadRequestException('No se puede registrar disponibilidad en una fecha pasada');
    }
    return this.dataSource.transaction(async (manager) => {
      const services = await this.requireManagedServices(manager, actorId, userId, input.fecha);
      await exigirPeriodoAtencion(manager, input.fecha);
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`profesional-${userId}-${input.fecha}`]);
      const day = new Intl.DateTimeFormat('es-BO', { weekday: 'long', timeZone: 'UTC' })
        .format(new Date(`${input.fecha}T00:00:00Z`));
      const slots = await manager.query(
        `SELECT 1 FROM serviciosiiipp.horario h
         JOIN public.parametro p ON p.id = h.id_dia AND p.id_estado = 1
         WHERE h.id_servicio = ANY($1::varchar[]) AND h.id_estado = 1
           AND (h.id_profesional IS NULL OR h.id_profesional = $2)
           AND lower(btrim(p.valor)) = $3 AND h.hora_inicio <= $4::time AND h.hora_fin >= $5::time
           AND NOT EXISTS (
             SELECT 1 FROM serviciosiiipp.bloque_agenda b
             WHERE b.id_estado = 1 AND (b.id_servicio IS NULL OR b.id_servicio = h.id_servicio)
               AND (b.id_profesional IS NULL OR b.id_profesional = $2)
               AND $6::date BETWEEN b.fecha_inicio AND b.fecha_fin
               AND (b.hora_inicio IS NULL OR (b.hora_inicio < $5::time AND b.hora_fin > $4::time))
           ) LIMIT 1`,
        [services, userId, day, input.hora_inicio, input.hora_fin, input.fecha],
      );
      if (!slots.length) throw new BadRequestException('El bloque debe estar dentro del horario habilitado del servicio');
      const overlaps = await manager.getRepository(Disponibilidad)
        .createQueryBuilder('availability')
        .where('availability.id_usuario = :userId AND availability.fecha = :fecha AND availability.id_estado = 1', {
          userId,
          fecha: input.fecha,
        })
        .andWhere('availability.hora_inicio < :end AND availability.hora_fin > :start', {
          start: input.hora_inicio,
          end: input.hora_fin,
        })
        .getExists();
      if (overlaps) throw new BadRequestException('El bloque se superpone con una disponibilidad ya registrada');
      const repository = manager.getRepository(Disponibilidad);
      const start = normalizeTime(input.hora_inicio);
      const previous = await repository.findOneBy({ id_usuario: userId, fecha: input.fecha, hora_inicio: start });
      if (previous) {
        return repository.save({
          ...previous,
          hora_fin: normalizeTime(input.hora_fin),
          id_estado: 1,
          _user_updated: actorId,
          _updated_at: new Date(),
        });
      }
      return repository.save(repository.create({
        id: randomUUID(),
        id_usuario: userId,
        fecha: input.fecha,
        hora_inicio: start,
        hora_fin: normalizeTime(input.hora_fin),
        id_estado: 1,
        _user_created: actorId,
        _created_at: new Date(),
      }));
    });
  }

  /** Desactiva un bloque propio si no se superpone con una cita vigente. */
  async deactivate(id: string, actorId: string): Promise<Disponibilidad> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Disponibilidad);
      const availability = await repository.findOneBy({ id, id_estado: 1 });
      if (!availability) throw new NotFoundException('No se encontró el bloque activo');
      const userId = availability.id_usuario;
      await this.requireManagedServices(manager, actorId, userId, boliviaDate(new Date()));

      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`profesional-${userId}-${availability.fecha}`]);
      const busy = await manager.getRepository(Cita).createQueryBuilder('cita')
        .innerJoin('cita.estado', 'estado')
        .where('(cita.id_practicante = :userId OR cita.id_responsable = :userId)', { userId })
        .andWhere('cita.fecha = :fecha AND cita.hora_inicio < :fin AND cita.hora_fin > :inicio', {
          fecha: availability.fecha,
          inicio: availability.hora_inicio,
          fin: availability.hora_fin,
        })
        .andWhere('estado.descripcion IN (:...estados)', { estados: ['AGENDADA', 'EN_ATENCION', 'REAGENDADA'] })
        .getExists();
      if (busy) throw new BadRequestException('Reasigna o cancela la cita antes de quitar el bloque');

      const result = await repository.update({ id, id_usuario: userId, id_estado: 1 }, {
        id_estado: 2,
        _user_updated: actorId,
        _updated_at: new Date(),
      });
      if (!result.affected) throw new NotFoundException('No se encontró el bloque activo');
      return repository.findOneByOrFail({ id });
    });
  }

  /** Obtiene los servicios que el responsable y el profesional tienen en común. */
  private async requireManagedServices(manager: EntityManager, actorId: string, userId: string, date: string): Promise<string[]> {
    const today = boliviaDate(new Date());
    const rows = await manager.query<{ id_servicio: string }[]>(
      `SELECT DISTINCT a.id_servicio
       FROM serviciosiiipp.servicio_personal a
       JOIN seguridad.rol ar ON ar.id = a.id_rol AND ar.id_estado = 1
       JOIN serviciosiiipp.servicio s ON s.id = a.id_servicio AND s.id_estado = 1
       JOIN serviciosiiipp.servicio_personal p ON p.id_servicio = a.id_servicio
       JOIN seguridad.rol pr ON pr.id = p.id_rol AND pr.id_estado = 1
       JOIN seguridad.usuario u ON u.id = p.id_usuario AND u.id_estado = 1 AND u._deleted_at IS NULL
       WHERE a.id_usuario = $1 AND a.id_estado = 1 AND lower(btrim(ar.descripcion)) = 'responsable'
         AND a.fecha_inicio <= LEAST($3::date, $4::date) AND (a.fecha_fin IS NULL OR a.fecha_fin >= GREATEST($3::date, $4::date))
         AND p.id_usuario = $2 AND p.id_estado = 1
         AND p.fecha_inicio <= $3::date AND (p.fecha_fin IS NULL OR p.fecha_fin >= $3::date)
         AND ($1 = $2 OR lower(btrim(pr.descripcion)) = 'practicante')`,
      [actorId, userId, date, today],
    );
    if (!rows.length) throw new ForbiddenException('Solo el responsable vigente puede gestionar la disponibilidad de su equipo');
    return rows.map(({ id_servicio }) => id_servicio);
  }
}

function toMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function normalizeTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

function boliviaDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}
