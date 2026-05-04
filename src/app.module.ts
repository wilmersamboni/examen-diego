import { Module } from '@nestjs/common';
import { SucursalesModule } from './sucursales/sucursales.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FranjasModule } from './franjas/franjas.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { ReservasModule } from './reservas/reservas.module';

@Module({
  imports: [SucursalesModule,
    TypeOrmModule.forRoot({
  type: 'postgres',
  host: 'localhost',
  port: 5435,
  username: 'postgres',
  password: 'postgres',
  database: 'restaurantes',
  autoLoadEntities: true,
  synchronize: true,
}),
    FranjasModule,
    UsuariosModule,
    ReservasModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
