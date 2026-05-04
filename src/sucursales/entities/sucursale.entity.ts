import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Franja } from '../../franjas/entities/franja.entity';

@Entity()
export class Sucursale {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  @Column({ default: '' })
  notificaciones: string;

  @Column({ default: 'SIN_GARANTIA' })
  politicaCobro: string; // SIN_GARANTIA | GARANTIA_TARJETA | DEPOSITO_PREVIO

  @OneToMany(() => Franja, (franja) => franja.sucursal, { cascade: true })
  franjas: Franja[];
}
