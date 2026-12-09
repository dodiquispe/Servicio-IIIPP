import { Resolver, Query, Mutation, Args, Int, Context } from '@nestjs/graphql';
import { ParametrosService } from './parametros.service.js';
import { Parametro } from './entities/parametro.entity.js';
import { CreateParametroInput } from './dto/create-parametro.input.js';
import { UpdateParametroInput } from './dto/update-parametro.input.js';
import { Public, Roles } from '../../seguridad/auth/graphql-auth.decorator.js';
import type { AuthenticatedRequest } from '../../seguridad/auth/graphql-auth.guard.js';

@Resolver(() => Parametro)
@Roles('administrador', 'coordinador')
export class ParametrosResolver {
  constructor(private readonly parametrosService: ParametrosService) {}

  /**
   * Crea un parámetro con el actor autenticado.
   * @param createParametroInput Entrada del catálogo.
   * @param context Entrada con el usuario y sus roles.
   * @returns Salida con el parámetro creado.
   * @throws Solo Administrador puede modificar tipo_atencion.
   */
  @Mutation(() => Parametro)
  createParametro(
    @Args('createParametroInput') createParametroInput: CreateParametroInput,
    @Context() context: { req: AuthenticatedRequest },
  ) {
    return this.parametrosService.create(createParametroInput, context.req.user);
  }

  @Query(() => [Parametro], { name: 'parametros' })
  @Public()
  findAll() {
    return this.parametrosService.findAll();
  }

  @Query(() => [Parametro], { name: 'parametrosByTipo' })
  @Public()
  findAllByTipo(@Args('tipo', { type: () => String }) tipo: string) {
    return this.parametrosService.findAllByTipo(tipo);
  }

  @Query(() => Parametro, { name: 'parametro' })
  findOne(@Args('id', { type: () => Int }) id: number) {
    return this.parametrosService.findOne(id);
  }

  /**
   * Actualiza los campos permitidos del parámetro.
   * @param updateParametroInput Entrada con el id y los cambios.
   * @param context Entrada con el usuario y sus roles.
   * @returns Salida con el parámetro editado.
   * @throws Solo Administrador puede modificar tipo_atencion o el parámetro no existe.
   */
  @Mutation(() => Parametro)
  updateParametro(
    @Args('updateParametroInput') updateParametroInput: UpdateParametroInput,
    @Context() context: { req: AuthenticatedRequest },
  ) {
    return this.parametrosService.update(
      updateParametroInput.id,
      updateParametroInput,
      context.req.user,
    );
  }

  /**
   * Da de baja un parámetro y conserva la referencia histórica.
   * @param id Entrada con el identificador.
   * @param context Entrada con el usuario y sus roles.
   * @returns Salida con el registro eliminado lógicamente.
   * @throws Solo Administrador puede modificar tipo_atencion o el parámetro no existe.
   */
  @Mutation(() => Parametro)
  removeParametro(@Args('id', { type: () => Int }) id: number, @Context() context: { req: AuthenticatedRequest }) {
    return this.parametrosService.remove(id, context.req.user);
  }
}
