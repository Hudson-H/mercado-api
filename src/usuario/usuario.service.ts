import 'dotenv/config';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Prisma, Usuarios } from '../../generated/prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsuarioService {
  constructor(private prisma: PrismaService) {}

  async usuario(
    usuariosWhereInput: Prisma.UsuariosWhereInput,
  ): Promise<Usuarios | null> {
    const usuario = await this.prisma.usuarios.findFirst({
      where: usuariosWhereInput,
    });
    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado');
    }
    return usuario;
  }

  async usuarios(params: {
    skip?: number;
    take?: number;
    cursor?: Prisma.UsuariosWhereUniqueInput;
    where?: Prisma.UsuariosWhereInput;
    orderBy?: Prisma.UsuariosOrderByWithRelationInput;
  }): Promise<Usuarios[] | []> {
    const { skip, take, cursor, where, orderBy } = params;
    const usuarios = await this.prisma.usuarios.findMany({
      skip,
      take,
      cursor,
      where,
      orderBy,
    });
    if (usuarios.length === 0) {
      throw new NotFoundException('Nenhum usuário encontrado');
    }
    return usuarios;
  }

  async createUsuario(data: Prisma.UsuariosCreateInput): Promise<Usuarios> {
    const usuarioExistente = await this.usuario({ email: data.email });
    if (usuarioExistente) {
      throw new ConflictException('Usuário já existente');
    }
    const salt = await bcrypt.genSalt(Number(process.env.SALT_ROUNDS));
    const hashSenha = await bcrypt.hash(data.senha, salt);
    const dataToCreate = { ...data, senha: hashSenha };
    const usuarioCriado = this.prisma.usuarios.create({
      data: dataToCreate,
    });
    return usuarioCriado;
  }

  async updateUsuario(params: {
    where: Prisma.UsuariosWhereUniqueInput;
    data: Prisma.UsuariosUpdateInput;
  }): Promise<Usuarios> {
    const { where, data } = params;
    const usuarioExistente = await this.usuario(where);
    if (!usuarioExistente) {
      throw new NotFoundException('Usuário não encontrado');
    }
    return this.prisma.usuarios.update({
      data,
      where,
    });
  }

  async deleteUsuarios(
    where: Prisma.UsuariosWhereUniqueInput,
  ): Promise<Usuarios> {
    const usuarioExistente = this.usuario(where);
    if (!usuarioExistente) {
      throw new NotFoundException('Usuário não existe no banco');
    }
    return this.prisma.usuarios.delete({
      where,
    });
  }
}
