import { IsEmail, IsString, Matches, Max, Min } from 'class-validator';

export class SignUpDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Max(20)
  @Min(1)
  nomeUsuario!: string;

  @IsString()
  @Min(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/, {
    message:
      'A senha deve ter pelo menos 8 caracteres, incluindo maiúscula, minúscula, número e caractere especial',
  })
  senha!: string;
}
