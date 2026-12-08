import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Roles } from '../../seguridad/auth/graphql-auth.decorator.js';
import type { AuthenticatedRequest } from '../../seguridad/auth/graphql-auth.guard.js';
import { CitasService } from './citas.service.js';
import { Cita } from './entities/cita.entity.js';
import { Pago } from './entities/pago.entity.js';
import { Reserva } from './entities/reserva.entity.js';
import { CambiarEstadoGestionInput, RegistrarPagoManualInput } from './dto/atencion.input.js';

type Contexto = { req: AuthenticatedRequest };

@Resolver()
@Roles('administrador', 'coordinador', 'responsable', 'practicante', 'secretaria')
export class CitasResolver {
  constructor(private readonly citas: CitasService) {}

  @Query(() => [Cita])
  citasAgenda(@Context() ctx: Contexto) {
    const user = ctx.req.user!;
    return this.citas.agenda(user.sub, user.roles);
  }

  @Query(() => [Pago])
  @Roles('secretaria')
  pagosReserva(@Args('idReserva') id: string) { return this.citas.pagosReserva(id); }

  @Mutation(() => Pago)
  @Roles('administrador')
  registrarPagoManual(@Args('input') input: RegistrarPagoManualInput, @Context() ctx: Contexto) {
    return this.citas.registrarPagoManual(input, ctx.req.user!.sub);
  }

  @Mutation(() => Reserva)
  @Roles('administrador')
  cambiarEstadoGestion(@Args('input') input: CambiarEstadoGestionInput, @Context() ctx: Contexto) {
    return this.citas.cambiarEstadoGestion(input, ctx.req.user!.sub);
  }

  @Mutation(() => Cita)
  @Roles('administrador', 'coordinador', 'responsable')
  asignarPracticante(@Args('idCita') id: string, @Args('idPracticante') practicante: string, @Context() ctx: Contexto) {
    const user = ctx.req.user!;
    return this.citas.asignarPracticante(id, practicante, user.sub, user.roles);
  }

  @Mutation(() => Cita)
  @Roles('responsable')
  marcarAsistencia(@Args('idCita') id: string, @Args('asistio') asistio: boolean, @Context() ctx: Contexto) {
    const user = ctx.req.user!;
    return this.citas.marcarAsistencia(id, asistio, user.sub, user.roles);
  }

}
