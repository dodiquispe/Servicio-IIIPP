import { Field, Int, ObjectType } from '@nestjs/graphql';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { Usuario } from '../../../seguridad/usuario/entities/usuario.entity.js';
import type { Relation } from 'typeorm';
import { Servicio } from '../../servicio/entities/servicio.entity.js';
import {
  CanalReserva,
  EstadoPago,
  EstadoReserva,
} from '../atencion.enums.js';
import { Expediente } from './expediente.entity.js';
import { Persona } from '../../../seguridad/persona/entities/persona.entity.js';
import { Estado } from '../../../seguridad/estado/entities/estado.entity.js';
import { Pago } from './pago.entity.js';

@Entity('reserva', { schema: 'serviciosiiipp' })
@ObjectType()
export class Reserva {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  @Field()
  id: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  @Field(() => String, { nullable: true })
  id_expediente: string | null;

  @ManyToOne(() => Expediente, { nullable: true })
  @JoinColumn({ name: 'id_expediente' })
  @Field(() => Expediente, { nullable: true })
  expediente: Relation<Expediente | null>;

  @Column({ type: 'varchar', length: 50, nullable: true })
  @Field(() => String, { nullable: true })
  id_persona: string | null;

  @ManyToOne(() => Persona, { nullable: true })
  @JoinColumn({ name: 'id_persona' })
  @Field(() => Persona, { nullable: true })
  persona: Relation<Persona | null>;

  @Column({ type: 'int', nullable: true })
  @Field(() => Int, { nullable: true })
  id_estado: number | null;

  @ManyToOne(() => Estado, { nullable: true })
  @JoinColumn({ name: 'id_estado' })
  @Field(() => Estado, { nullable: true })
  estado: Relation<Estado | null>;

  @OneToMany(() => Pago, (pago) => pago.reserva)
  @Field(() => [Pago])
  pagos: Relation<Pago[]>;

  @Column({ type: 'varchar', length: 50 })
  @Field()
  id_servicio: string;

  @ManyToOne(() => Servicio, { nullable: false })
  @JoinColumn({ name: 'id_servicio' })
  @Field(() => Servicio)
  servicio: Servicio;

  @Column({ type: 'varchar', length: 50, nullable: true })
  @Field(() => String, { nullable: true })
  id_profesional: string | null;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'id_profesional' })
  @Field(() => Usuario, { nullable: true })
  profesional: Relation<Usuario | null>;

  @Column({ type: 'date' })
  @Field()
  fecha: string;

  @Column({ type: 'time' })
  @Field()
  hora_inicio: string;

  @Column({ type: 'time' })
  @Field()
  hora_fin: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  @Field(() => String, { nullable: true })
  motivo_consulta: string | null;

  @Column({ type: 'enum', enum: EstadoReserva, default: EstadoReserva.RESERVADA })
  @Field(() => EstadoReserva)
  estado_reserva: EstadoReserva;

  @Column({ type: 'enum', enum: CanalReserva, default: CanalReserva.WEB })
  @Field(() => CanalReserva)
  canal: CanalReserva;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  @Field(() => String, { nullable: true })
  monto: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  @Field(() => String, { nullable: true })
  nit_factura: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  @Field(() => String, { nullable: true })
  razon_social_factura: string | null;

  @Column({ type: 'enum', enum: EstadoPago, nullable: true })
  @Field(() => EstadoPago, { nullable: true })
  estado_pago: EstadoPago | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  @Field(() => String, { nullable: true })
  id_transaccion_pasarela: string | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  @Field(() => String, { nullable: true })
  vence_pago: Date | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  id_marcado_no_asistio_por: string | null;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'id_marcado_no_asistio_por' })
  @Field(() => Usuario, { nullable: true })
  marcado_no_asistio_por: Relation<Usuario | null>;
}
