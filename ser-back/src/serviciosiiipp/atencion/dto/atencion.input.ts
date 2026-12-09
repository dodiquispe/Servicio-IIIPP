import { Field, InputType, Int } from '@nestjs/graphql';
import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min, Matches, MinLength, IsNumberString, IsBoolean } from 'class-validator';
import {
  CanalReserva,
  ResultadoReagendamiento,
} from '../atencion.enums.js';

@InputType()
export class CreateExpedienteInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  id_persona: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  id_servicio: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  id_profesional: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  motivo_consulta: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  institucion_referencia?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  id_institucion_referencia?: string;
}

@InputType()
export class CreateReservaInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  id_expediente: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  id_servicio: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  id_profesional: string;

  @Field()
  @IsDateString()
  fecha: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  hora_inicio: string;

  @Field(() => CanalReserva, { nullable: true })
  @IsOptional()
  @IsEnum(CanalReserva)
  canal?: CanalReserva;
}

@InputType()
export class CreateReservaPublicaInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  id_persona: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  id_servicio: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  id_profesional?: string;

  @Field()
  @IsDateString()
  fecha: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  hora_inicio: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  motivo_consulta: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsNumberString()
  @MaxLength(50)
  nit_factura?: string | null;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  razon_social_factura?: string | null;
}

@InputType()
export class RegistrarPagoManualInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  id_reserva: string;

  @Field()
  @IsNumberString()
  @Matches(/^\d+(?:\.\d{1,2})?$/)
  monto: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  referencia?: string | null;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  observacion?: string | null;
}

@InputType()
export class CambiarEstadoGestionInput {
  @Field() @IsString() @IsNotEmpty() id_reserva: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(150) tipo_estado: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(60) codigo: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(500) motivo: string;
}

@InputType()
export class CreateReagendamientoInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  id_reserva: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  motivo: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  solicitado_por: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  autorizado_por?: string;

  @Field(() => ResultadoReagendamiento)
  @IsEnum(ResultadoReagendamiento)
  resultado: ResultadoReagendamiento;

  @Field()
  @IsDateString()
  fecha_anterior: string;

  @Field()
  @IsString()
  hora_anterior: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsDateString()
  fecha_nueva?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  hora_nueva?: string;
}

@InputType()
export class CreateSesionInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  id_expediente: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  id_reserva?: string;

  @Field()
  @IsDateString()
  fecha_sesion: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  id_tipo_atencion: number;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  accion_realizada: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  observaciones?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  id_registrado_por?: string;
}

@InputType()
export class CreateBloqueAgendaInput {
  @Field()
  @IsDateString()
  fecha_inicio: string;

  @Field()
  @IsDateString()
  fecha_fin: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  hora_inicio?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  hora_fin?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  id_profesional?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  id_servicio?: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  motivo: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  creado_por: string;
}

@InputType()
export class CerrarExpedienteInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  id: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  id_estado_caso: number;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  conclusion_diagnostico: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  derivaciones?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  id_servicio_destino?: string;
}

@InputType()
export class ReasignarExpedienteInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  id_expediente: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  id_profesional: string;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  confirmar_reasignacion?: boolean;
}

@InputType()
export class ReagendarCitaInput {
  @Field() @IsString() fecha: string;
  @Field() @IsString() hora_inicio: string;
  @Field() @IsString() @MaxLength(300) motivo: string;
}
