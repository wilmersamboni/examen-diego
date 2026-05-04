import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Sucursale } from './entities/sucursale.entity';
import { Repository } from 'typeorm';
import { CreateSucursaleDto } from './dto/create-sucursale.dto';
import { UpdateSucursaleDto } from './dto/update-sucursale.dto';

@Injectable()
export class SucursalesService {

  constructor(
    @InjectRepository(Sucursale)
    private readonly reposotorySucursal: Repository<Sucursale>
  ){}

  async create(createSucursaleDto: CreateSucursaleDto) {
    try {
      const sucursal = this.reposotorySucursal.create(createSucursaleDto);
      return await this.reposotorySucursal.save(sucursal);
    } catch (error) {
      throw new InternalServerErrorException('Error al crear sucursal');
    }
  }

  async findAll() {
    return await this.reposotorySucursal.find();
  }

  async findOne(id: string) {
    const sucursal = await this.reposotorySucursal.findOneBy({ id });

    if (!sucursal) {
      throw new NotFoundException('Sucursal no encontrada');
    }

    return sucursal;
  }

  async update(id: string, updateSucursaleDto: UpdateSucursaleDto) {
    const sucursal = await this.findOne(id);

    await this.reposotorySucursal.update(id, updateSucursaleDto);

    return { message: 'Actualizado correctamente' };
  }

  async remove(id: string) {
    const result = await this.reposotorySucursal.delete(id);

    if (result.affected === 0) {
      throw new NotFoundException('Sucursal no encontrada');
    }

    return { message: 'Eliminado correctamente' };
  }
}