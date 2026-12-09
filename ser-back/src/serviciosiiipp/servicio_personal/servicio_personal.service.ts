import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, IsNull, Not, Repository } from 'typeorm';
import { Rol } from '../../seguridad/rol/entities/rol.entity.js';
import {
  canManageRole,
  findUniqueRoleHolder,
  normalizeRoleName,
} from '../../utils/business-rules.js';
import { Usuario } from '../../seguridad/usuario/entities/usuario.entity.js';
import { SysToken } from '../../seguridad/usuario/entities/sys-token.entity.js';
import { UsuarioRol } from '../../seguridad/usuario_rol/entities/usuario_rol.entity.js';
import { AccountActivity } from '../../seguridad/usuario/entities/account-activity.entity.js';
import { CreateServicioPersonalInput } from './dto/create-servicio_personal.input.js';
import { UpdateServicioPersonalInput } from './dto/update-servicio_personal.input.js';
import { ServicioPersonal } from './entities/servicio_personal.entity.js';
import { Servicio } from '../servicio/entities/servicio.entity.js';
import { AssignStaffInput } from './dto/assign-staff.input.js';
import { NotificacionesService } from '../../seguridad/notificaciones/notificaciones.service.js';
import { serviciosConResponsable } from '../servicio/servicio.service.js';

@Injectable()
export class ServicioPersonalService {
  constructor(
    @InjectRepository(ServicioPersonal, 'services')
    private readonly servicioPersonalRepository: Repository<ServicioPersonal>,
    @InjectDataSource('services')
    private readonly dataSource: DataSource,
    private readonly notificaciones: NotificacionesService,
  ) {}

  async create(
    input: CreateServicioPersonalInput,
    actorId: string,
  ): Promise<ServicioPersonal> {
    return this.dataSource.transaction(async (manager) => {
      await this.lockUser(manager, input.id_usuario);
      await this.lockService(manager, input.id_servicio);
      const values = {
        ...input,
        fecha_inicio:
          input.fecha_inicio ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date()),
        fecha_fin: input.fecha_fin ?? null,
        id_estado: input.id_estado ?? 1,
      };
      this.validateDateRange(values);
      await this.validateAssignment(manager, values);
      await this.assertActorMayAssign(
        manager,
        actorId,
        values.id_rol,
        values.id_servicio,
      );
      const repository = manager.getRepository(ServicioPersonal);
      const assignment = await repository.save(
        repository.create({
          id: randomUUID(),
          ...values,
        }),
      );
      await this.audit(manager, assignment, actorId, 'ASIGNAR_PERSONAL', null);
      return this.findOneWith(manager, assignment.id);
    });
  }

  async findAll(actorId: string): Promise<ServicioPersonal[]> {
    const roles = await this.actorRoles(
      this.servicioPersonalRepository.manager,
      actorId,
    );
    const query = this.servicioPersonalRepository
      .createQueryBuilder('assignment')
      .leftJoinAndSelect('assignment.servicio', 'service')
      .leftJoinAndSelect('assignment.rol', 'role')
      .leftJoinAndSelect('assignment.usuario', 'user')
      .leftJoinAndSelect('user.persona', 'person')
      .leftJoinAndSelect('user.usuario_rol', 'userRoles')
      .leftJoinAndSelect('userRoles.rol', 'userRole');
    if (
      roles.some((role) => role.includes('responsable')) &&
      !roles.includes('administrador') &&
      !roles.includes('coordinador')
    ) {
      const ownServiceIds = await this.servicioPersonalRepository.find({
        where: { id_usuario: actorId, id_estado: 1 },
        relations: { rol: true },
      });
      const ids = ownServiceIds
        .filter((item) =>
          normalizeRoleName(item.rol?.descripcion ?? '').includes(
            'responsable',
          ),
        )
        .map((item) => item.id_servicio);
      if (!ids.length) return [];
      query.andWhere('assignment.id_servicio IN (:...ids)', { ids });
    }
    return query.orderBy('assignment.fecha_inicio', 'DESC').getMany();
  }

  async update(
    id: string,
    input: UpdateServicioPersonalInput,
    actorId: string,
  ): Promise<ServicioPersonal> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(ServicioPersonal);
      const initial = await repository.findOneBy({ id });
      if (!initial) {
        throw new NotFoundException(
          `No se encontró la asignación con ID ${id}`,
        );
      }
      const userIds = [...new Set([initial.id_usuario, input.id_usuario ?? initial.id_usuario])].sort();
      for (const userId of userIds) await this.lockUser(manager, userId);
      const serviceIds = [...new Set([initial.id_servicio, input.id_servicio ?? initial.id_servicio])].sort();
      for (const serviceId of serviceIds) await this.lockService(manager, serviceId);
      const current = await repository.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!current) throw new NotFoundException(`No se encontró la asignación con ID ${id}`);
      const updated = { ...current, ...input };
      this.validateDateRange(updated);
      await this.assertActorMayAssign(
        manager,
        actorId,
        updated.id_rol,
        updated.id_servicio,
      );
      if (
        updated.id_servicio !== current.id_servicio ||
        updated.id_rol !== current.id_rol ||
        updated.id_usuario !== current.id_usuario ||
        updated.fecha_inicio !== current.fecha_inicio
      ) {
        const today = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'America/La_Paz',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(new Date());
        current.fecha_fin ??=
          today < current.fecha_inicio ? current.fecha_inicio : today;
        current.id_estado = 2;
        await repository.save(current);
        await this.audit(manager, current, actorId, 'CAMBIAR_ASIGNACION_BAJA', {
          id_servicio: current.id_servicio, id_usuario: current.id_usuario,
          id_rol: current.id_rol, fecha_fin: current.fecha_fin, id_estado: 1,
        });
        const nextAssignment = repository.create({
          ...updated,
          id: randomUUID(),
          fecha_inicio:
            updated.fecha_inicio < today ? today : updated.fecha_inicio,
          id_estado: 1,
        });
        await this.validateAssignment(manager, nextAssignment);
        const saved = await repository.save(nextAssignment);
        await this.audit(manager, saved, actorId, 'CAMBIAR_ASIGNACION_ALTA', {
          id_asignacion_anterior: current.id, estado_anterior: 1,
        });
        return this.findOneWith(manager, saved.id);
      }
      await this.validateAssignment(manager, updated, id);
      await repository.save(updated);
      await this.audit(manager, updated, actorId, 'EDITAR_ASIGNACION', {
        anterior: { id_servicio: current.id_servicio, id_usuario: current.id_usuario, id_rol: current.id_rol, fecha_inicio: current.fecha_inicio, fecha_fin: current.fecha_fin, id_estado: current.id_estado },
        nuevo: { id_servicio: updated.id_servicio, id_usuario: updated.id_usuario, id_rol: updated.id_rol, fecha_inicio: updated.fecha_inicio, fecha_fin: updated.fecha_fin, id_estado: updated.id_estado },
      });
      return this.findOneWith(manager, id);
    });
  }

  async remove(id: string, actorId: string): Promise<ServicioPersonal> {
    return this.finalizeAssignment(id, actorId);
  }

  async setUserActive(
    idUsuario: string,
    active: boolean,
    actorId: string,
  ): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const users = manager.getRepository(Usuario);
      await this.lockUser(manager, idUsuario, false);
      const user = await users.findOneBy({ id: idUsuario });
      if (!user || user.id_estado === 3)
        throw new NotFoundException(`No se encontró el usuario ${idUsuario}`);
      const roleRows = await manager
        .getRepository(UsuarioRol)
        .createQueryBuilder('userRole')
        .innerJoinAndSelect('userRole.rol', 'role')
        .where('userRole.id_usuario = :idUsuario AND userRole.id_estado != 3', {
          idUsuario,
        })
        .andWhere('role.id_estado = 1')
        .getMany();
      for (const link of roleRows) {
        await this.assertActorMayAssign(manager, actorId, link.id_rol, null);
      }
      if (active) {
        for (const link of roleRows) {
          const role = await link.rol;
          const holder = await findUniqueRoleHolder(
            manager,
            role.descripcion,
            idUsuario,
          );
          if (holder) {
            const roleName = normalizeRoleName(role.descripcion);
            throw new BadRequestException(
              `Ya existe un${roleName === 'secretaria' ? 'a' : ''} ${roleName} activo; use la reactivación confirmada para reemplazarlo`,
            );
          }
        }
      }
      if (
        active &&
        (
          await Promise.all(
            roleRows.map(async (link) =>
              /responsable|practicante/i.test((await link.rol).descripcion),
            ),
          )
        ).some(Boolean)
      ) {
        throw new BadRequestException(
          'Para reactivar a un responsable o practicante use la opción de reactivación con servicio',
        );
      }
      let affectedAssignments = await manager.getRepository(ServicioPersonal).find({
        where: { id_usuario: idUsuario, id_estado: 1 },
      });
      for (const serviceId of [...new Set(affectedAssignments.map(item => item.id_servicio))].sort()) {
        await this.lockService(manager, serviceId);
      }
      affectedAssignments = await manager.getRepository(ServicioPersonal).find({
        where: { id_usuario: idUsuario, id_estado: 1 },
      });
      const now = new Date();
      user.id_estado = active ? 1 : 2;
      user._updated_at = now;
      await users.save(user);
      if (!active) {
        await manager
          .getRepository(SysToken)
          .update(
            { id_usuario: idUsuario, revocado_en: IsNull() },
            { revocado_en: now },
          );
        const endedAt = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'America/La_Paz', year: 'numeric', month: '2-digit', day: '2-digit',
        }).format(now);
        for (const assignment of affectedAssignments) {
          assignment.id_estado = 2;
          assignment.fecha_fin = assignment.fecha_inicio > endedAt ? assignment.fecha_inicio : endedAt;
          await manager.getRepository(ServicioPersonal).save(assignment);
          await this.audit(manager, assignment, actorId, 'BAJA_ASIGNACION_POR_CUENTA', {
            estado_anterior: 1, estado_nuevo: 2,
          });
          await this.notificarServicioSinResponsable(manager, assignment, actorId, endedAt);
        }
        await manager
          .getRepository(UsuarioRol)
          .update(
            { id_usuario: idUsuario, id_estado: 1 },
            { id_estado: 2, _updated_at: now },
          );
      } else {
        await manager
          .getRepository(UsuarioRol)
          .update(
            { id_usuario: idUsuario, id_estado: 2 },
            { id_estado: 1, _updated_at: now },
          );
      }
      await manager.getRepository(AccountActivity).save({
        id: randomUUID(), id_usuario: idUsuario, id_actor: actorId,
        accion: active ? 'ACTIVAR_PERSONAL' : 'DAR_BAJA_PERSONAL',
        datos: {
          estado_anterior: active ? 2 : 1,
          estado_nuevo: active ? 1 : 2,
          id_asignaciones_finalizadas: active ? [] : affectedAssignments.map(item => item.id),
        },
        fecha: now,
      });
      return true;
    });
  }

  async findForUser(userId: string): Promise<ServicioPersonal[]> {
    return this.servicioPersonalRepository.find({
      where: { id_usuario: userId },
      relations: { servicio: true, rol: true },
      order: { fecha_inicio: 'DESC' },
    });
  }

  async findOne(id: string): Promise<ServicioPersonal> {
    return this.findOneWith(this.servicioPersonalRepository.manager, id);
  }

  async assignStaff(
    input: AssignStaffInput,
    actorId: string,
  ): Promise<boolean> {
    const role = await this.dataSource
      .getRepository(Rol)
      .findOneBy({ id: input.id_rol, id_estado: 1 });
    if (!role) throw new NotFoundException('El rol no existe o está inactivo');
    const requiresService = /responsable|practicante/i.test(role.descripcion);
    if (requiresService !== Boolean(input.id_servicio)) {
      throw new BadRequestException(
        'El servicio debe coincidir con el rol asignado',
      );
    }
    if (!input.id_servicio) {
      await this.assertActorMayAssign(
        this.dataSource.manager,
        actorId,
        role.id,
        null,
      );
      return false;
    }
    const current = input.id_asignacion
      ? await this.servicioPersonalRepository.findOneBy({
          id: input.id_asignacion,
          id_usuario: input.id_usuario,
        })
      : null;
    if (input.id_asignacion && !current)
      throw new NotFoundException('No se encontró la asignación del usuario');
    if (current) {
      await this.update(
        current.id,
        {
          id: current.id,
          id_servicio: input.id_servicio,
          id_usuario: input.id_usuario,
          id_rol: input.id_rol,
          fecha_inicio: input.fecha_inicio,
          fecha_fin: input.fecha_fin ?? null,
        },
        actorId,
      );
      return true;
    }
    await this.create(
      {
        id_servicio: input.id_servicio,
        id_usuario: input.id_usuario,
        id_rol: input.id_rol,
        fecha_inicio: input.fecha_inicio,
        fecha_fin: input.fecha_fin ?? null,
        id_estado: 1,
      },
      actorId,
    );
    return true;
  }

  async finalizeAssignment(
    id: string,
    actorId: string,
  ): Promise<ServicioPersonal> {
    return this.dataSource.transaction(async (manager) => {
      const assignments = manager.getRepository(ServicioPersonal);
      const initial = await assignments.findOneBy({ id });
      if (!initial) {
        throw new NotFoundException(
          `No se encontró la asignación con ID ${id}`,
        );
      }
      await this.lockService(manager, initial.id_servicio);
      const assignment = await assignments.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!assignment) throw new NotFoundException(`No se encontró la asignación con ID ${id}`);
      if (assignment.id_estado !== 1) {
        throw new BadRequestException('La asignación ya está dada de baja');
      }
      await this.assertActorMayAssign(
        manager,
        actorId,
        assignment.id_rol,
        assignment.id_servicio,
      );

      const today = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/La_Paz',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
      assignment.fecha_fin =
        today < assignment.fecha_inicio ? assignment.fecha_inicio : today;
      assignment.id_estado = 2;
      await assignments.save(assignment);
      await this.audit(manager, assignment, actorId, 'DAR_BAJA_ASIGNACION', {
        estado_anterior: 1, estado_nuevo: 2, fecha_fin: assignment.fecha_fin,
      });
      await this.notificarServicioSinResponsable(manager, assignment, actorId, today);

      return this.findOneWith(manager, id);
    });
  }

  /**
   * Avisa a Coordinación cuando la baja de un responsable deja vacante su servicio.
   * @param manager Entrada con la transacción de baja.
   * @param assignment Entrada con la asignación finalizada.
   * @param actorId Entrada con quien efectuó la baja.
   * @param fecha Entrada con el día de la baja en La Paz.
   * @returns Salida al registrar el aviso, si corresponde.
   */
  private async notificarServicioSinResponsable(manager: EntityManager, assignment: ServicioPersonal, actorId: string, fecha: string): Promise<void> {
    if (!assignment.id_rol || assignment.fecha_inicio > fecha) return;
    const rol = await manager.getRepository(Rol).findOneBy({ id: assignment.id_rol });
    if (!rol || !normalizeRoleName(rol.descripcion).includes('responsable')) return;
    const servicios = manager.getRepository(Servicio);
    if (await serviciosConResponsable(servicios).andWhere('servicio.id = :id', { id: assignment.id_servicio }).getExists()) return;
    const servicio = await servicios.findOneBy({ id: assignment.id_servicio, id_estado: 1 });
    if (!servicio) return;
    const destinatarios = await this.notificaciones.obtenerUsuariosPorRol('coordinador', manager);
    await this.notificaciones.notificar('servicio_sin_responsable', destinatarios, {
      claveOrigen: `${assignment.id}:${fecha}`, titulo: 'Servicio sin responsable',
      mensaje: `${servicio.servicio} · ${fecha}`, enlace: '/administracion/responsables-servicio', actorId,
    }, manager);
  }

  private async lockService(
    manager: EntityManager,
    serviceId: string,
  ): Promise<void> {
    const service = await manager
      .getRepository(Servicio)
      .createQueryBuilder('servicio')
      .setLock('pessimistic_write')
      .where('servicio.id = :serviceId', { serviceId })
      .getOne();
    if (!service) {
      throw new NotFoundException(
        `No se encontró el servicio con ID ${serviceId}`,
      );
    }
  }

  private async lockUser(manager: EntityManager, userId: string, requireActive = true): Promise<void> {
    const user = await manager.getRepository(Usuario).findOne({
      where: { id: userId }, lock: { mode: 'pessimistic_write' },
    });
    if (!user || (requireActive && user.id_estado !== 1) || user.id_estado === 3 || user._deleted_at) {
      throw new NotFoundException(`No se encontró el usuario activo con ID ${userId}`);
    }
  }

  private async actorRoles(
    manager: EntityManager,
    actorId: string,
  ): Promise<string[]> {
    const roles = await manager
      .getRepository(UsuarioRol)
      .createQueryBuilder('userRole')
      .innerJoin('userRole.rol', 'role')
      .where('userRole.id_usuario = :actorId AND userRole.id_estado = 1', {
        actorId,
      })
      .andWhere('role.id_estado = 1')
      .select('role.descripcion', 'descripcion')
      .getRawMany<{ descripcion: string }>();
    return roles.map((role) => normalizeRoleName(role.descripcion));
  }

  async responsablesDisponibles(): Promise<Usuario[]> {
    return this.dataSource.getRepository(Usuario).createQueryBuilder('usuario')
      .innerJoin('usuario.usuario_rol', 'usuarioRol', 'usuarioRol.id_estado = 1')
      .innerJoin('usuarioRol.rol', 'rol', "rol.id_estado = 1 AND LOWER(rol.descripcion) LIKE '%responsable%'")
      .leftJoinAndSelect('usuario.persona', 'persona')
      .where('usuario.id_estado = 1 AND usuario._deleted_at IS NULL')
      .orderBy('persona.nombres', 'ASC').addOrderBy('persona.primer_apellido', 'ASC')
      .getMany();
  }

  private async audit(
    manager: EntityManager,
    assignment: Pick<ServicioPersonal, 'id' | 'id_servicio' | 'id_usuario' | 'id_rol' | 'fecha_inicio' | 'fecha_fin' | 'id_estado'>,
    actorId: string,
    accion: string,
    extra: Record<string, unknown> | null,
  ): Promise<void> {
    await manager.getRepository(AccountActivity).save({
      id: randomUUID(), id_usuario: assignment.id_usuario, id_actor: actorId,
      accion,
      datos: {
        id_asignacion: assignment.id, id_servicio: assignment.id_servicio,
        id_usuario: assignment.id_usuario, id_rol: assignment.id_rol,
        fecha_inicio: assignment.fecha_inicio, fecha_fin: assignment.fecha_fin,
        id_estado: assignment.id_estado, ...extra,
      },
      fecha: new Date(),
    });
  }

  private async assertActorMayAssign(
    manager: EntityManager,
    actorId: string,
    roleId: string | null,
    serviceId: string | null,
  ): Promise<void> {
    if (!roleId) throw new BadRequestException('La asignación necesita un rol');
    const targetRole = await manager
      .getRepository(Rol)
      .findOneBy({ id: roleId, id_estado: 1 });
    if (!targetRole)
      throw new NotFoundException('El rol no existe o está inactivo');
    const actorRoles = await this.actorRoles(manager, actorId);
    if (
      !actorRoles.some((role) => canManageRole(role, targetRole.descripcion))
    ) {
      throw new ForbiddenException(
        'No puede administrar asignaciones de ese rol',
      );
    }
    if (
      !serviceId ||
      actorRoles.includes('administrador') ||
      actorRoles.includes('coordinador')
    )
      return;
    const targetName = normalizeRoleName(targetRole.descripcion);
    if (targetName !== 'practicante') {
      throw new ForbiddenException(
        'Solo Administrador o Coordinador pueden asignar responsables',
      );
    }
    const ownAssignment = await manager
      .getRepository(ServicioPersonal)
      .findOne({
        where: {
          id_usuario: actorId,
          id_servicio: serviceId,
          id_estado: 1,
        },
        relations: { rol: true },
      });
    if (
      !ownAssignment ||
      !normalizeRoleName(ownAssignment.rol?.descripcion ?? '').includes(
        'responsable',
      )
    ) {
      throw new ForbiddenException(
        'Solo puede asignar practicantes a su propio servicio',
      );
    }
  }

  private async validateAssignment(
    manager: EntityManager,
    assignment: Pick<
      ServicioPersonal,
      | 'id_servicio'
      | 'id_usuario'
      | 'id_rol'
      | 'fecha_inicio'
      | 'fecha_fin'
      | 'id_estado'
    >,
    excludedAssignmentId?: string,
  ): Promise<void> {
    const usuario = await manager.getRepository(Usuario).findOneBy({
      id: assignment.id_usuario,
      id_estado: 1,
    });
    if (!usuario) {
      throw new NotFoundException(
        `No se encontró el usuario con ID ${assignment.id_usuario}`,
      );
    }
    if (!assignment.id_rol) {
      throw new BadRequestException(
        'Debe seleccionar un rol de responsable o practicante para la asignación',
      );
    }

    const roleLink = await manager.getRepository(UsuarioRol).findOne({
      where: {
        id_usuario: assignment.id_usuario,
        id_rol: assignment.id_rol ?? undefined,
        id_estado: 1,
      },
      relations: { rol: true },
    });
    const role = roleLink ? await roleLink.rol : null;
    if (!role || role.id_estado !== 1) {
      throw new BadRequestException(
        'El usuario debe tener activo el rol seleccionado',
      );
    }
    if (assignment.id_estado !== 1) {
      throw new BadRequestException(
        'No se puede crear una asignación de personal inactiva',
      );
    }
    const roleName = role.descripcion
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase();
    if (!['responsable', 'practicante', 'secretaria'].some(allowed => roleName.includes(allowed))) {
      throw new BadRequestException('Solo se puede asignar personal Responsable, Practicante o Secretaria');
    }
    const isResponsible = roleName.includes('responsable');

    const assignments = manager.getRepository(ServicioPersonal);
    const duplicateAssignment = assignments
      .createQueryBuilder('assignment')
      .where('assignment.id_servicio = :serviceId', {
        serviceId: assignment.id_servicio,
      })
      .andWhere('assignment.id_estado != 3')
      .andWhere('assignment.id_usuario = :userId', {
        userId: assignment.id_usuario,
      })
      .andWhere('assignment.fecha_inicio <= :fechaFin', {
        fechaFin: assignment.fecha_fin ?? '9999-12-31',
      })
      .andWhere(
        '(assignment.fecha_fin IS NULL OR assignment.fecha_fin >= :fechaInicio)',
        { fechaInicio: assignment.fecha_inicio },
      );
    if (excludedAssignmentId) {
      duplicateAssignment.andWhere('assignment.id != :excludedId', {
        excludedId: excludedAssignmentId,
      });
    }
    if (await duplicateAssignment.getOne()) {
      throw new BadRequestException(
        'El usuario ya tiene una asignación en ese perÃ­odo para este servicio',
      );
    }

    if (!isResponsible) return;

    const activeResponsible = assignments
      .createQueryBuilder('assignment')
      .innerJoin(
        Rol,
        'rol',
        'rol.id = assignment.id_rol AND rol.id_estado = :active',
        { active: 1 },
      )
      .where('assignment.id_servicio = :serviceId', {
        serviceId: assignment.id_servicio,
      })
      .andWhere('assignment.id_estado = 1')
      .andWhere('assignment.fecha_inicio <= :fechaFin', {
        fechaFin: assignment.fecha_fin ?? '9999-12-31',
      })
      .andWhere(
        '(assignment.fecha_fin IS NULL OR assignment.fecha_fin >= :fechaInicio)',
        { fechaInicio: assignment.fecha_inicio },
      )
      .andWhere('rol.descripcion ILIKE :responsibleRole', {
        responsibleRole: '%responsable%',
      });
    if (excludedAssignmentId) {
      activeResponsible.andWhere('assignment.id != :excludedId', {
        excludedId: excludedAssignmentId,
      });
    }
    if (await activeResponsible.getOne()) {
      throw new BadRequestException(
        'El servicio ya tiene un responsable asignado en ese perÃ­odo',
      );
    }
  }

  private validateDateRange(
    assignment: Pick<ServicioPersonal, 'fecha_inicio' | 'fecha_fin'>,
  ): void {
    if (
      assignment.fecha_fin &&
      assignment.fecha_fin < assignment.fecha_inicio
    ) {
      throw new BadRequestException(
        'La fecha de fin no puede ser anterior a la fecha de inicio',
      );
    }
  }

  private async findOneWith(
    manager: EntityManager,
    id: string,
  ): Promise<ServicioPersonal> {
    const assignment = await manager.getRepository(ServicioPersonal).findOne({
      where: { id },
      relations: {
        servicio: true,
        rol: true,
        usuario: { persona: true, usuario_rol: { rol: true } },
      },
    });
    if (!assignment) {
      throw new NotFoundException(`No se encontró la asignación con ID ${id}`);
    }
    return assignment;
  }
}
