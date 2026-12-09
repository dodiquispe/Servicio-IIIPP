import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateParametroInput } from './dto/create-parametro.input.js';
import { UpdateParametroInput } from './dto/update-parametro.input.js';
import { Parametro } from './entities/parametro.entity.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, QueryFailedError, Repository } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { AccountActivity } from '../../seguridad/usuario/entities/account-activity.entity.js';
import { hasRequiredRole } from '../../seguridad/auth/graphql-roles.guard.js';

interface ActorParametro { sub: string; roles: string[] }

@Injectable()
export class ParametrosService {
  constructor(
    @InjectRepository(Parametro, 'services')
    private readonly parametroRepository: Repository<Parametro>,
  ) {}
  /**
   * Crea un parámetro válido y audita el alta del tipo de atención.
   * @param createParametroInput Entrada con los datos del parámetro.
   * @param actor Entrada con el usuario y sus roles.
   * @returns Salida con el parámetro persistido.
   * @throws Solo Administrador puede modificar tipo_atencion o los campos son inválidos.
   */
  async create(createParametroInput: CreateParametroInput, actor?: ActorParametro): Promise<Parametro> {
    const parametro = this.parametroRepository.create({
      ...createParametroInput,
      id_estado: createParametroInput.id_estado ?? 1,
    });
    await this.validateInstitutionType(parametro);
    return this.guardarCambio(parametro, actor);
  }

  async findAll(): Promise<Parametro[]> {
    return await this.parametroRepository.find();
  }

  async findOne(id: number): Promise<Parametro> {
    const parametro = await this.parametroRepository.findOneBy({
      id,
      id_estado: Not(3),
    });

    if (!parametro) {
      throw new NotFoundException(`No se encontró el parámetro con ID ${id}`);
    }

    return parametro;
  }

  /**
   * Consulta las opciones activas de un grupo.
   * @param tipo Entrada con el grupo.
   * @returns Salida con las opciones activas ordenadas.
   */
  async findAllByTipo(tipo: string): Promise<Parametro[]> {
    return this.parametroRepository
      .createQueryBuilder('parametro')
      .where('LOWER(BTRIM(parametro.tipo)) = LOWER(BTRIM(:tipo))', { tipo })
      .andWhere('parametro.id_estado = :active', { active: 1 })
      .orderBy('parametro.valor', 'ASC')
      .getMany();
  }
  /**
   * Edita el parámetro y conserva el grupo de los tipos de atención.
   * @param id Entrada con el identificador.
   * @param updateParametroInput Entrada con los campos editables.
   * @param actor Entrada con el usuario y sus roles.
   * @returns Salida con el parámetro actualizado.
   * @throws tipo no puede cambiar a otro grupo o el parámetro no existe.
   */
  async update(
    id: number,
    updateParametroInput: UpdateParametroInput,
    actor?: ActorParametro,
  ): Promise<Parametro> {
    const parametro = await this.findOne(id);
    const anterior = { tipo: parametro.tipo, valor: parametro.valor, id_estado: parametro.id_estado };
    const actualizado = this.parametroRepository.merge(
      parametro,
      updateParametroInput,
    );

    await this.validateInstitutionType(actualizado);
    return this.guardarCambio(actualizado, actor, anterior);
  }

  /**
   * Cambia el estado del parámetro a Eliminado.
   * @param id Entrada con el identificador.
   * @param actor Entrada con el usuario y sus roles.
   * @returns Salida con el parámetro eliminado lógicamente.
   * @throws Solo Administrador puede modificar tipo_atencion o el parámetro no existe.
   */
  async remove(id: number, actor?: ActorParametro): Promise<Parametro> {
    const parametro = await this.findOne(id);
    const anterior = { tipo: parametro.tipo, valor: parametro.valor, id_estado: parametro.id_estado };
    parametro.id_estado = 3;

    return this.guardarCambio(parametro, actor, anterior);
  }

  /**
   * Aplica las reglas de administración del catálogo clínico y audita dentro de la misma transacción.
   * @param parametro Entrada con el dato a guardar.
   * @param actor Entrada con las credenciales verificadas del actor.
   * @param anterior Entrada con la instantánea previa al cambio.
   * @returns Salida con el parámetro persistido.
   * @throws Solo Administrador puede modificar tipo_atencion, tipo no puede cambiar de grupo o id_estado inválido.
   */
  private async guardarCambio(parametro: Parametro, actor?: ActorParametro, anterior?: Pick<Parametro, 'tipo' | 'valor' | 'id_estado'>): Promise<Parametro> {
    const grupo = 'tipo_atencion';
    const esTipoAtencion = (parametro.tipo.trim().toLowerCase() === grupo || anterior?.tipo.trim().toLowerCase() === grupo);
    if (!esTipoAtencion) return this.saveParameter(parametro);
    if (!actor || !hasRequiredRole(actor.roles, ['administrador'])) {
      throw new ForbiddenException('Solo Administrador puede modificar tipo_atencion');
    }
    if (parametro.tipo.trim().toLowerCase() !== grupo || (anterior && anterior.tipo.trim().toLowerCase() !== grupo)) {
      throw new BadRequestException('tipo no puede cambiar de grupo para tipo_atencion');
    }
    if (![1, 2, 3].includes(parametro.id_estado)) throw new BadRequestException('id_estado debe ser Activo, Inactivo o Eliminado');
    parametro.tipo = grupo;
    return this.parametroRepository.manager.transaction(async (manager) => {
      const saved = await manager.getRepository(Parametro).save(parametro);
      await manager.getRepository(AccountActivity).save({
        id: randomUUID(), id_usuario: actor.sub, id_actor: actor.sub, accion: 'CAMBIAR_TIPO_ATENCION',
        datos: { id: saved.id, anterior: anterior ?? null, nuevo: { valor: saved.valor, id_estado: saved.id_estado } },
        fecha: new Date(),
      });
      return saved;
    });
  }

  private async validateInstitutionType(parametro: Parametro): Promise<void> {
    if (typeof parametro.valor !== 'string' || !parametro.valor.trim() || typeof parametro.tipo !== 'string' || !parametro.tipo.trim()) throw new BadRequestException('El valor y el tipo del parámetro son obligatorios');
    if (parametro.valor.length > 200 || parametro.tipo.length > 200) throw new BadRequestException('El valor y el tipo no pueden superar 200 caracteres');
    if (parametro.tipo.trim().toLowerCase().replace(/ /g, '_') !== 'tipo_institucion' || parametro.id_estado !== 1) return;
    parametro.valor = parametro.valor.trim();
    const query = this.parametroRepository.createQueryBuilder('p')
      .where("LOWER(REPLACE(BTRIM(p.tipo), ' ', '_')) = 'tipo_institucion'")
      .andWhere('p.id_estado = 1 AND LOWER(BTRIM(p.valor)) = LOWER(:name)', { name: parametro.valor });
    if (parametro.id) query.andWhere('p.id != :id', { id: parametro.id });
    if (await query.getExists()) throw new BadRequestException('Ya existe un tipo de institución activo con ese nombre');
  }

  private async saveParameter(parametro: Parametro): Promise<Parametro> {
    try { return await this.parametroRepository.save(parametro); }
    catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { constraint?: string }).constraint === 'uq_tipo_institucion_nombre_activo') throw new BadRequestException('Ya existe un tipo de institución activo con ese nombre');
      throw error;
    }
  }
}
