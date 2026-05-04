import { Module } from '@nestjs/common';
import { SucursalesService } from './sucursales.service';
import { SucursalesController } from './sucursales.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sucursale } from './entities/sucursale.entity';

@Module({
  controllers: [SucursalesController],
  providers: [SucursalesService],
  imports: [
    TypeOrmModule.forFeature([Sucursale])
  ]
})
export class SucursalesModule {}
