import { ValidationPipe } from '@nestjs/common';
import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Roles } from '../../seguridad/auth/graphql-auth.decorator.js';
import type { AuthenticatedRequest } from '../../seguridad/auth/graphql-auth.guard.js';
import { CreateDisponibilidadInput } from './dto/create-disponibilidad.input.js';
import { Disponibilidad } from './entities/disponibilidad.entity.js';
import { DisponibilidadService } from './disponibilidad.service.js';

interface GraphqlContext { req: AuthenticatedRequest; }

const validarDisponibilidad = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });

@Resolver(() => Disponibilidad)
@Roles('responsable', 'practicante')
export class DisponibilidadResolver {
  constructor(private readonly service: DisponibilidadService) {}

  @Query(() => [Disponibilidad])
  miDisponibilidad(
    @Context() context: GraphqlContext,
    @Args('desde', { nullable: true }) desde?: string,
    @Args('hasta', { nullable: true }) hasta?: string,
    @Args('idProfesional', { type: () => String, nullable: true }) idProfesional?: string,
  ): Promise<Disponibilidad[]> {
    const actor = context.req.user!.sub;
    return this.service.findForUser(actor, idProfesional ?? actor, desde, hasta);
  }

  @Mutation(() => Disponibilidad)
  @Roles('responsable')
  guardarDisponibilidad(
    @Args('input', validarDisponibilidad) input: CreateDisponibilidadInput,
    @Context() context: GraphqlContext,
    @Args('idProfesional', { type: () => String, nullable: true }) idProfesional?: string,
  ): Promise<Disponibilidad> {
    const actor = context.req.user!.sub;
    return this.service.create(input, actor, idProfesional ?? actor);
  }

  @Mutation(() => Disponibilidad)
  @Roles('responsable')
  desactivarDisponibilidad(
    @Args('id') id: string,
    @Context() context: GraphqlContext,
  ): Promise<Disponibilidad> {
    return this.service.deactivate(id, context.req.user!.sub);
  }
}
