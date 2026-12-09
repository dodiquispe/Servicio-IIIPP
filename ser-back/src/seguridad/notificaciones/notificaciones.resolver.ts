import { Args, Context, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Roles } from '../auth/graphql-auth.decorator.js';
import type { AuthenticatedRequest } from '../auth/graphql-auth.guard.js';
import { PaginaNotificaciones } from './notificaciones.model.js';
import { NotificacionesService } from './notificaciones.service.js';

interface ContextoNotificaciones { req: AuthenticatedRequest }

@Resolver()
@Roles('administrador', 'coordinador', 'secretaria', 'responsable', 'practicante')
export class NotificacionesResolver {
  constructor(private readonly notificaciones: NotificacionesService) {}

  /**
   * Obtiene la bandeja personal.
   * @param context Entrada con el actor autenticado.
   * @param pagina Entrada con la página solicitada.
   * @param limite Entrada con el tamaño de página.
   * @returns Salida con la página del actor.
   * @throws pagina debe ser mayor o igual a 1 o limite debe estar entre 1 y 100.
   */
  @Query(() => PaginaNotificaciones)
  misNotificaciones(
    @Context() context: ContextoNotificaciones,
    @Args('pagina', { type: () => Int, defaultValue: 1 }) pagina: number,
    @Args('limite', { type: () => Int, defaultValue: 20 }) limite: number,
  ) {
    return this.notificaciones.listar(context.req.user!.sub, pagina, limite);
  }

  /**
   * Cuenta las notificaciones pendientes.
   * @param context Entrada con el actor autenticado.
   * @returns Salida con el contador personal.
   */
  @Query(() => Int)
  contarNoLeidas(@Context() context: ContextoNotificaciones) {
    return this.notificaciones.contarNoLeidas(context.req.user!.sub);
  }

  /**
   * Marca una notificación personal.
   * @param context Entrada con el actor autenticado.
   * @param id Entrada con el identificador de la notificación.
   * @returns Salida verdadera si se encuentra la notificación del actor.
   * @throws id debe ser un UUID válido o No se encontró la notificación.
   */
  @Mutation(() => Boolean)
  marcarLeida(@Context() context: ContextoNotificaciones, @Args('id') id: string) {
    return this.notificaciones.marcarLeida(context.req.user!.sub, id);
  }

  /**
   * Marca las notificaciones pendientes del actor.
   * @param context Entrada con el actor autenticado.
   * @returns Salida con el número que pasó a leído.
   */
  @Mutation(() => Int)
  marcarTodasLeidas(@Context() context: ContextoNotificaciones) {
    return this.notificaciones.marcarTodasLeidas(context.req.user!.sub);
  }
}
