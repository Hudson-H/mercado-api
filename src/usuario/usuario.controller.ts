import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { UsuarioService } from './usuario.service';
import { Public } from '../decorators/public';
import { SignUpDto } from './signUp.dto';

@Controller('usuario')
export class UsuarioController {
  constructor(private readonly usuarioService: UsuarioService) {}

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('novo')
  signIn(@Body() signUpDto: SignUpDto) {
    return this.usuarioService.createUsuario(signUpDto);
  }
}
