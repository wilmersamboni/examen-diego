import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Sucursale } from '../../sucursales/entities/sucursale.entity';
import { Reserva } from '../../reservas/entities/reserva.entity';

@Entity()
export class Franja {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'time' })
  horaInicio: string; // e.g. "18:00"

  @Column({ type: 'time' })
  horaFin: string; // e.g. "19:00"

  @Column({ type: 'int' })
  capacidadMesas: number;

  @Column({ type: 'int' })
  capacidadSillas: number;

  @ManyToOne(() => Sucursale, (sucursal) => sucursal.franjas, {
    onDelete: 'CASCADE',
  })
  sucursal: Sucursale;

  @Column()
  sucursalId: string;

  @OneToMany(() => Reserva, (reserva) => reserva.franja)
  reservas: Reserva[];
}
