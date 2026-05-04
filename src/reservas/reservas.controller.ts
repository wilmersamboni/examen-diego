import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ValidationPipe,
} from '@nestjs/common';
import { ReservasService } from './reservas.service';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { UpdateReservaDto } from './dto/update-reserva.dto';
import { EstadoReserva } from './entities/reserva.entity';

@Controller('reservas')
export class ReservasController {
  constructor(private readonly reservasService: ReservasService) {}

  @Post()
  create(@Body(ValidationPipe) dto: CreateReservaDto) {
    return this.reservasService.create(dto);
  }

  /**
   * GET /reservas
   *   ?sucursalId=  → solo reservas de esa sucursal
   *   ?franjaId=    → solo reservas de esa franja
   *   ?usuarioId=   → solo reservas de ese cliente
   *   ?estado=      → filtrar por estado
   */
  @Get()
  findAll(
    @Query('sucursalId') sucursalId?: string,
    @Query('franjaId') franjaId?: string,
    @Query('usuarioId') usuarioId?: string,
    @Query('estado') estado?: EstadoReserva,
  ) {
    return this.reservasService.findAll({ sucursalId, franjaId, usuarioId, estado });
  }

  @Get('lista-espera')
  findListaEspera(@Query('sucursalId') sucursalId?: string) {
    return this.reservasService.findListaEspera(sucursalId);
  }

  @Get('disponibilidad/:franjaId')
  getDisponibilidad(@Param('franjaId') franjaId: string) {
    return this.reservasService.getDisponibilidad(franjaId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reservasService.findOne(id);
  }

  @Patch(':id/confirmar')
  confirmar(@Param('id') id: string) {
    return this.reservasService.confirmar(id);
  }

  @Patch(':id/cancelar')
  cancelar(@Param('id') id: string) {
    return this.reservasService.cancelar(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body(ValidationPipe) dto: UpdateReservaDto) {
    return this.reservasService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.reservasService.remove(id);
  }
}
