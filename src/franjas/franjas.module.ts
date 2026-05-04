import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FranjasService } from './franjas.service';
import { FranjasController } from './franjas.controller';
import { Franja } from './entities/franja.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Franja])],
  controllers: [FranjasController],
  providers: [FranjasService],
  exports: [FranjasService],
})
export class FranjasModule {}
