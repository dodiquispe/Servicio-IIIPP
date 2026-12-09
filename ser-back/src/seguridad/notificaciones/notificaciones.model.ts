import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class Notificacion {
  @Field() id: string;
  @Field() evento: string;
  @Field() titulo: string;
  @Field() mensaje: string;
  @Field() enlace: string;
  @Field() fecha: Date;
  @Field(() => Date, { nullable: true }) leidaEn: Date | null;
}

@ObjectType()
export class PaginaNotificaciones {
  @Field(() => [Notificacion]) items: Notificacion[];
  @Field(() => Int) total: number;
  @Field(() => Int) noLeidas: number;
  @Field(() => Int) pacientesNuevos: number;
}
