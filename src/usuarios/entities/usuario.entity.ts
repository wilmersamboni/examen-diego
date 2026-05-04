import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Reserva } from '../../reservas/entities/reserva.entity';
import { Sucursale } from '../../sucursales/entities/sucursale.entity';

@Entity()
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  @Column({ nullable: true })
  telefono: string;

  @Column({ unique: true })
  login: string;

  @Column()
  password: string;

  @Column({ default: 'CLIENTE' })
  rol: string; // GERENTE | HOST | CLIENTE

  /** Solo aplica para HOST y GERENTE — null para clientes */
  @Column({ nullable: true })
  sucursalId: string;

  @ManyToOne(() => Sucursale, { nullable: true, eager: true })
  sucursal: Sucursale;

  @OneToMany(() => Reserva, (reserva) => reserva.usuario)
  reservas: Reserva[];
}
