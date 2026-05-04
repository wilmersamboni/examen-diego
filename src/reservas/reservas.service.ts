import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reserva, EstadoReserva } from './entities/reserva.entity';
import { Franja } from '../franjas/entities/franja.entity';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { UpdateReservaDto } from './dto/update-reserva.dto';

export interface FiltrosReserva {
  sucursalId?: string;
  franjaId?: string;
  usuarioId?: string;
  estado?: EstadoReserva;
}

@Injectable()
export class ReservasService {
  constructor(
    @InjectRepository(Reserva)
    private readonly reservaRepository: Repository<Reserva>,
    @InjectRepository(Franja)
    private readonly franjaRepository: Repository<Franja>,
  ) {}

  async create(createReservaDto: CreateReservaDto): Promise<Reserva> {
    const franja = await this.franjaRepository.findOneBy({
      id: createReservaDto.franjaId,
    });
    if (!franja) throw new NotFoundException('Franja no encontrada');

    const reservasActivas = await this.reservaRepository
      .createQueryBuilder('r')
      .select('COALESCE(SUM(r.numSillas), 0)', 'total')
      .where('r.franjaId = :franjaId', { franjaId: createReservaDto.franjaId })
      .andWhere('r.estado IN (:...estados)', {
        estados: [EstadoReserva.CONFIRMADA, EstadoReserva.PENDIENTE],
      })
      .getRawOne<{ total: string }>();

    const ocupadas = parseInt(reservasActivas?.total ?? '0', 10);
    const disponibles = franja.capacidadSillas - ocupadas;

    const estado =
      createReservaDto.numSillas > disponibles
        ? EstadoReserva.LISTA_ESPERA
        : EstadoReserva.PENDIENTE;

    try {
      const reserva = this.reservaRepository.create({ ...createReservaDto, estado });
      return await this.reservaRepository.save(reserva);
    } catch {
      throw new InternalServerErrorException('Error al crear reserva');
    }
  }

  /**
   * Listado general con filtros opcionales:
   *   ?sucursalId=  filtra por sucursal (join con franja)
   *   ?franjaId=    filtra por franja
   *   ?usuarioId=   filtra por cliente
   *   ?estado=      filtra por estado
   */
  async findAll(filtros: FiltrosReserva = {}): Promise<Reserva[]> {
    const qb = this.reservaRepository
      .createQueryBuilder('reserva')
      .leftJoinAndSelect('reserva.franja', 'franja')
      .leftJoinAndSelect('franja.sucursal', 'sucursal')
      .leftJoinAndSelect('reserva.usuario', 'usuario')
      .orderBy('reserva.createdAt', 'DESC');

    if (filtros.sucursalId) {
      qb.andWhere('franja.sucursalId = :sucursalId', {
        sucursalId: filtros.sucursalId,
      });
    }
    if (filtros.franjaId) {
      qb.andWhere('reserva.franjaId = :franjaId', { franjaId: filtros.franjaId });
    }
    if (filtros.usuarioId) {
      qb.andWhere('reserva.usuarioId = :usuarioId', {
        usuarioId: filtros.usuarioId,
      });
    }
    if (filtros.estado) {
      qb.andWhere('reserva.estado = :estado', { estado: filtros.estado });
    }

    return qb.getMany();
  }

  async findListaEspera(sucursalId?: string): Promise<Reserva[]> {
    const qb = this.reservaRepository
      .createQueryBuilder('reserva')
      .leftJoinAndSelect('reserva.franja', 'franja')
      .leftJoinAndSelect('reserva.usuario', 'usuario')
      .where('reserva.estado = :estado', { estado: EstadoReserva.LISTA_ESPERA })
      .orderBy('reserva.createdAt', 'ASC');

    if (sucursalId) {
      qb.andWhere('franja.sucursalId = :sucursalId', { sucursalId });
    }

    return qb.getMany();
  }

  async findByFranja(franjaId: string): Promise<Reserva[]> {
    return this.reservaRepository.find({
      where: { franjaId },
      relations: ['usuario'],
      order: { createdAt: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Reserva> {
    const reserva = await this.reservaRepository.findOne({
      where: { id },
      relations: ['franja', 'usuario'],
    });
    if (!reserva) throw new NotFoundException('Reserva no encontrada');
    return reserva;
  }

  async confirmar(id: string): Promise<Reserva> {
    // Usamos una transacción con SELECT FOR UPDATE para evitar
    // que dos confirmaciones simultáneas pasen el mismo control de capacidad
    return this.reservaRepository.manager.transaction(async (em) => {
      // Bloqueo pesimista: nadie más puede modificar esta fila hasta que terminemos
      const reserva = await em.findOne(Reserva, {
        where: { id },
        relations: ['franja'],
        lock: { mode: 'pessimistic_write' },
      });

      if (!reserva) throw new NotFoundException('Reserva no encontrada');

      if (reserva.estado === EstadoReserva.CONFIRMADA) {
        throw new BadRequestException('La reserva ya está confirmada');
      }

      if (
        reserva.estado === EstadoReserva.CANCELADA ||
        reserva.estado === EstadoReserva.NO_SHOW ||
        reserva.estado === EstadoReserva.COMPLETADA
      ) {
        throw new BadRequestException(
          `No se puede confirmar una reserva en estado ${reserva.estado}`,
        );
      }

      // Calcular sillas realmente ocupadas en esa franja (sin contar esta misma reserva)
      const resultado = await em
        .createQueryBuilder(Reserva, 'r')
        .select('COALESCE(SUM(r.numSillas), 0)', 'total')
        .where('r.franjaId = :franjaId', { franjaId: reserva.franjaId })
        .andWhere('r.id != :id', { id })
        .andWhere('r.estado IN (:...estados)', {
          estados: [EstadoReserva.CONFIRMADA, EstadoReserva.PENDIENTE],
        })
        .getRawOne<{ total: string }>();

      const ocupadas = parseInt(resultado?.total ?? '0', 10);
      const franja = reserva.franja;

      if (!franja) throw new NotFoundException('Franja asociada no encontrada');

      const disponibles = franja.capacidadSillas - ocupadas;

      if (reserva.numSillas > disponibles) {
        throw new BadRequestException(
          `Sin capacidad: se requieren ${reserva.numSillas} sillas ` +
            `pero solo hay ${disponibles} disponibles en esta franja.`,
        );
      }

      reserva.estado = EstadoReserva.CONFIRMADA;
      return em.save(reserva);
    });
  }

  async cancelar(id: string): Promise<Reserva> {
    const reserva = await this.findOne(id);
    reserva.estado = EstadoReserva.CANCELADA;
    return this.reservaRepository.save(reserva);
  }

  async update(id: string, updateReservaDto: UpdateReservaDto) {
    await this.findOne(id);
    await this.reservaRepository.update(id, updateReservaDto);
    return { message: 'Reserva actualizada correctamente' };
  }

  async remove(id: string) {
    const result = await this.reservaRepository.delete(id);
    if (result.affected === 0)
      throw new NotFoundException('Reserva no encontrada');
    return { message: 'Reserva eliminada correctamente' };
  }

  async getDisponibilidad(franjaId: string) {
    const franja = await this.franjaRepository.findOneBy({ id: franjaId });
    if (!franja) throw new NotFoundException('Franja no encontrada');

    const result = await this.reservaRepository
      .createQueryBuilder('r')
      .select('COALESCE(SUM(r.numSillas), 0)', 'total')
      .where('r.franjaId = :franjaId', { franjaId })
      .andWhere('r.estado IN (:...estados)', {
        estados: [EstadoReserva.CONFIRMADA, EstadoReserva.PENDIENTE],
      })
      .getRawOne<{ total: string }>();

    const ocupadas = parseInt(result?.total ?? '0', 10);
    return {
      disponibles: franja.capacidadSillas - ocupadas,
      total: franja.capacidadSillas,
    };
  }
}
