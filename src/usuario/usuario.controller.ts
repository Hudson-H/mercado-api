import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { UsuarioService } from './usuario.service';
import { Public } from '../decorators/public';
import { SignUpDto } from './signUp.dto';

@Controller('usuario')
export class UsuarioController {
  constructor(private readonly usuarioService: UsuarioService) {}

  @HttpCode(HttpStatus.OK)
  @Post('novo')
  signIn(@Body() signUpDto: SignUpDto) {
    return this.usuarioService.createUsuario(signUpDto);
  }

  @HttpCode(HttpStatus.OK)
  @Get('lista')
  usuarios(@Query('limit') limit: number, @Query('page') page: number) {
    return this.usuarioService.usuarios({ take: limit, skip: page * limit });
  }
}
