import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Informe um email válido.' })
  email!: string;

  @IsString()
  @MinLength(1, { message: 'A senha é obrigatória.' })
  password!: string;
}
