import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum PoliticaCobro {
  SIN_GARANTIA = 'SIN_GARANTIA',
  GARANTIA_TARJETA = 'GARANTIA_TARJETA',
  DEPOSITO_PREVIO = 'DEPOSITO_PREVIO',
}

export class CreateSucursaleDto {
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsOptional()
  @IsString()
  notificaciones?: string;

  @IsOptional()
  @IsEnum(PoliticaCobro)
  politicaCobro?: PoliticaCobro;
}
