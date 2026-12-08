import {
  Resolver,
  Query,
  Mutation,
  Args,
  Int,
  Field,
  ObjectType,
  Context,
} from '@nestjs/graphql';
import { HttpException, HttpStatus } from '@nestjs/common';
import { PersonaService } from './persona.service.js';
import { Persona } from './entities/persona.entity.js';
import { CreatePersonaInput, VerificarCarnetArgs } from './dto/create-persona.input.js';
import { UpdatePersonaInput } from './dto/update-persona.input.js';
import { CreatePacienteInput } from './dto/create-paciente.input.js';
import { AltaPersonaInput, AdmisionInicialInput, validarInputAlta } from './dto/alta-persona.input.js';
import type { AuthenticatedRequest } from '../auth/graphql-auth.guard.js';
import { PersonaArgs, PersonaOrderArgs } from './args/persona.args.js';
import { Public, Roles } from '../auth/graphql-auth.decorator.js';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { WindowRateLimiter } from '../../security/window-rate-limiter.js';

@ObjectType()
class AdmisionGuardada {
  @Field()
  id: string;
}

@ObjectType()
class PersonaReservable {
  @Field()
  id: string;

  @Field()
  esPaciente: boolean;
}

@ObjectType()
class PersonasPage {
  @Field(() => [Persona])
  rows: Persona[];

  @Field(() => Int)
  count: number;
}

@Resolver(() => Persona)
@Roles('responsable', 'administrador', 'coordinador')
export class PersonaResolver {
  private readonly carnetRateLimiter = new WindowRateLimiter(20, 15 * 60_000);
  constructor(
    private readonly personaService: PersonaService,
    @InjectDataSource('services')
    private readonly dataSource: DataSource,
  ) {}

  @Mutation(() => Persona)
  @Roles('administrador')
  createPaciente(
    @Args('input') input: CreatePacienteInput,
    @Context() context: { req: AuthenticatedRequest },
  ) {
    return this.personaService.createPaciente(input, context.req.user!.sub);
  }

  @Mutation(() => AdmisionGuardada)
  @Public()
  async admisionInicial(@Args('input', validarInputAlta) input: AdmisionInicialInput): Promise<AdmisionGuardada> {
    const persona = await this.personaService.crearPersonaAlta(input);
    return { id: persona.id };
  }

  /** Crea la persona en el alta de personal. */
  @Mutation(() => Persona)
  @Roles('administrador', 'coordinador', 'responsable', 'secretaria')
  crearPersonaPersonal(
    @Args('input', validarInputAlta) input: AltaPersonaInput,
    @Context() context: { req: AuthenticatedRequest },
  ) {
    return this.personaService.crearPersonaAlta(input, context.req.user!.sub);
  }

  @Mutation(() => Persona)
  @Public()
  createPersona(@Args('createPersonaInput') createPersonaInput: CreatePersonaInput) {
    return this.personaService.create(createPersonaInput);
  }

  @Query(() => PersonaReservable, { nullable: true })
  @Public()
  async personaPorCarnet(
    @Args() { nro_documento }: VerificarCarnetArgs,
    @Context() context: { req: AuthenticatedRequest & { ip?: string } },
  ): Promise<PersonaReservable | null> {
    if (!this.carnetRateLimiter.consume(context.req.ip ?? 'unknown')) {
      throw new HttpException('Se alcanzó el límite de verificaciones de carnet; intente más tarde', HttpStatus.TOO_MANY_REQUESTS);
    }
    const person = await this.personaService.findOneByCarnet(nro_documento);
    if (!person) return null;
    const [patientStatus] = await this.dataSource.query(
      `SELECT EXISTS (
        SELECT 1
        FROM serviciosiiipp.expediente
        WHERE id_persona = $1 AND deleted_at IS NULL
      ) AS "esPaciente"`,
      [person.id],
    ) as [{ esPaciente: boolean }];
    return {
      id: person.id,
      esPaciente: patientStatus.esPaciente,
    };
  }

  @Query(() => PersonasPage, { name: 'personas' })
  findAll(
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
    @Args('pagina', { type: () => Int, defaultValue: 1 }) pagina: number,
    @Args('search', { type: () => PersonaArgs, nullable: true })
    search?: PersonaArgs,
    @Args('order', { type: () => PersonaOrderArgs, nullable: true })
    order?: PersonaOrderArgs,
  ) {
    return this.personaService.findAll(limit, pagina, search, order);
  }

  @Query(() => Persona, { name: 'persona' })
  findOne(@Args('id', { type: () => String }) id: string) {
    return this.personaService.findOne(id);
  }

  @Mutation(() => Persona)
  updatePersona(@Args('updatePersonaInput') updatePersonaInput: UpdatePersonaInput) {
    return this.personaService.update(updatePersonaInput.id, updatePersonaInput);
  }

  @Mutation(() => Persona)
  removePersona(@Args('id', { type: () => String }) id: string) {
    return this.personaService.remove(id);
  }
}
