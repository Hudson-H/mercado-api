import 'dotenv/config';
import { Module } from '@nestjs/common';
import { UsuarioService } from './usuario.service';
import { UsuarioController } from './usuario.controller';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../prisma.module';

@Module({
  providers: [UsuarioService],
  exports: [UsuarioService],
  controllers: [UsuarioController],
  imports: [PrismaModule],
})
export class UsuarioModule {}
