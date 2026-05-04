import { IsInt, IsNotEmpty, IsString, IsUUID, Min } from 'class-validator';

export class CreateFranjaDto {
  @IsString()
  @IsNotEmpty()
  horaInicio: string;

  @IsString()
  @IsNotEmpty()
  horaFin: string;

  @IsInt()
  @Min(1)
  capacidadMesas: number;

  @IsInt()
  @Min(1)
  capacidadSillas: number;

  @IsUUID()
  sucursalId: string;
}
