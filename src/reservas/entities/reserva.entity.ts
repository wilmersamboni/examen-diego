import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Franja } from '../../franjas/entities/franja.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';

export enum EstadoReserva {
  PENDIENTE = 'PENDIENTE',
  CONFIRMADA = 'CONFIRMADA',
  CANCELADA = 'CANCELADA',
  NO_SHOW = 'NO_SHOW',
  COMPLETADA = 'COMPLETADA',
  LISTA_ESPERA = 'LISTA_ESPERA',
}

@Entity()
export class Reserva {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Franja, (franja) => franja.reservas, { onDelete: 'CASCADE' })
  franja: Franja;

  @Column()
  franjaId: string;

  @ManyToOne(() => Usuario, (usuario) => usuario.reservas, {
    onDelete: 'CASCADE',
  })
  usuario: Usuario;

  @Column()
  usuarioId: string;

  @Column({ type: 'int' })
  numSillas: number;

  @Column({
    type: 'enum',
    enum: EstadoReserva,
    default: EstadoReserva.PENDIENTE,
  })
  estado: EstadoReserva;

  @Column({ nullable: true })
  notas: string;

  @CreateDateColumn()
  createdAt: Date;
}
