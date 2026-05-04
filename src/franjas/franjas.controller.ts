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
import { FranjasService } from './franjas.service';
import { CreateFranjaDto } from './dto/create-franja.dto';
import { UpdateFranjaDto } from './dto/update-franja.dto';

@Controller('franjas')
export class FranjasController {
  constructor(private readonly franjasService: FranjasService) {}

  @Post()
  create(@Body(ValidationPipe) createFranjaDto: CreateFranjaDto) {
    return this.franjasService.create(createFranjaDto);
  }

  @Get()
  findAll(@Query('sucursalId') sucursalId?: string) {
    if (sucursalId) return this.franjasService.findBySucursal(sucursalId);
    return this.franjasService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.franjasService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body(ValidationPipe) updateFranjaDto: UpdateFranjaDto,
  ) {
    return this.franjasService.update(id, updateFranjaDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.franjasService.remove(id);
  }
}
