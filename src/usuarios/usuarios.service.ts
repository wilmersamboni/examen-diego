import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
  ) {}

  async create(createUsuarioDto: CreateUsuarioDto): Promise<Omit<Usuario, 'password'>> {
    try {
      const usuario = this.usuarioRepository.create(createUsuarioDto);
      const saved = await this.usuarioRepository.save(usuario);
      const { password: _, ...rest } = saved;
      return rest as Omit<Usuario, 'password'>;
    } catch (error) {
      throw new InternalServerErrorException('Error al crear usuario');
    }
  }

  async login(login: string, password: string) {
    const usuario = await this.usuarioRepository.findOne({
      where: { login },
      relations: ['sucursal'],
    });

    if (!usuario || usuario.password !== password) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    // En producción usarías @nestjs/jwt para generar un JWT real
    const { password: _, ...userData } = usuario;
    return {
      token: Buffer.from(`${usuario.id}:${usuario.rol}:${usuario.sucursalId ?? ''}`).toString('base64'),
      usuario: userData,
    };
  }

  async findAll(): Promise<Omit<Usuario, 'password'>[]> {
    const usuarios = await this.usuarioRepository.find({ relations: ['sucursal'] });
    return usuarios.map(({ password: _, ...rest }) => rest as Omit<Usuario, 'password'>);
  }

  async findOne(id: string): Promise<Usuario> {
    const usuario = await this.usuarioRepository.findOne({
      where: { id },
      relations: ['sucursal'],
    });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    return usuario;
  }

  async update(id: string, updateUsuarioDto: UpdateUsuarioDto) {
    await this.findOne(id);
    await this.usuarioRepository.update(id, updateUsuarioDto);
    return { message: 'Usuario actualizado correctamente' };
  }

  async remove(id: string) {
    const result = await this.usuarioRepository.delete(id);
    if (result.affected === 0)
      throw new NotFoundException('Usuario no encontrado');
    return { message: 'Usuario eliminado correctamente' };
  }
}
