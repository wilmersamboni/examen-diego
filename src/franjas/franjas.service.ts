import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Franja } from './entities/franja.entity';
import { CreateFranjaDto } from './dto/create-franja.dto';
import { UpdateFranjaDto } from './dto/update-franja.dto';

@Injectable()
export class FranjasService {
  constructor(
    @InjectRepository(Franja)
    private readonly franjaRepository: Repository<Franja>,
  ) {}

  async create(createFranjaDto: CreateFranjaDto): Promise<Franja> {
    try {
      const franja = this.franjaRepository.create(createFranjaDto);
      return await this.franjaRepository.save(franja);
    } catch (error) {
      throw new InternalServerErrorException('Error al crear franja');
    }
  }

  async findAll(): Promise<Franja[]> {
    return this.franjaRepository.find({ relations: ['sucursal'] });
  }

  async findBySucursal(sucursalId: string): Promise<Franja[]> {
    return this.franjaRepository.find({
      where: { sucursalId },
      relations: ['sucursal'],
    });
  }

  async findOne(id: string): Promise<Franja> {
    const franja = await this.franjaRepository.findOne({
      where: { id },
      relations: ['sucursal'],
    });
    if (!franja) throw new NotFoundException('Franja no encontrada');
    return franja;
  }

  async update(id: string, updateFranjaDto: UpdateFranjaDto) {
    await this.findOne(id);
    await this.franjaRepository.update(id, updateFranjaDto);
    return { message: 'Franja actualizada correctamente' };
  }

  async remove(id: string) {
    const result = await this.franjaRepository.delete(id);
    if (result.affected === 0)
      throw new NotFoundException('Franja no encontrada');
    return { message: 'Franja eliminada correctamente' };
  }
}
