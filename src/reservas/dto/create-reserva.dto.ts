import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { EstadoReserva } from '../entities/reserva.entity';

export class CreateReservaDto {
  @IsUUID()
  franjaId: string;

  @IsUUID()
  usuarioId: string;

  @IsInt()
  @Min(1)
  numSillas: number;

  @IsOptional()
  @IsEnum(EstadoReserva)
  estado?: EstadoReserva;

  @IsOptional()
  @IsString()
  notas?: string;
}
