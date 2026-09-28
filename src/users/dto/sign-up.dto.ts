import { Type } from 'class-transformer';
import {
  IsArray,
  IsDate,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export const PASSWORD_PATTERN =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

export const PASSWORD_MESSAGE =
  'A senha deve ter no mínimo 8 caracteres, incluindo uma letra maiúscula, uma letra minúscula, um número e um caractere especial.';

export class SignUpDto {
  @IsEmail({}, { message: 'Informe um email válido.' })
  email!: string;

  @IsString()
  @MaxLength(20, {
    message: 'O nome de usuário deve ter no máximo 20 caracteres.',
  })
  @MinLength(1, { message: 'O nome de usuário é obrigatório.' })
  username!: string;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres.' })
  @Matches(PASSWORD_PATTERN, { message: PASSWORD_MESSAGE })
  password!: string;

  @IsString({ message: 'O nome deve ser um texto.' })
  @IsNotEmpty({ message: 'O nome é obrigatório.' })
  name!: string;

  @IsString({ message: 'O telefone deve ser um texto.' })
  @IsNotEmpty({ message: 'O telefone é obrigatório.' })
  @MaxLength(20, { message: 'O telefone deve ter no máximo 20 caracteres.' })
  phone!: string;

  @Type(() => Date)
  @IsDate({ message: 'Informe uma data de nascimento válida.' })
  birthDate!: Date;

  @Type(() => Date)
  @IsDate({ message: 'Informe uma data de contratação válida.' })
  hireDate!: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate({ message: 'Informe uma data de desligamento válida.' })
  terminationDate?: Date;

  @IsOptional()
  @IsArray({ message: 'Os cargos devem ser uma lista.' })
  @IsUUID(undefined, {
    each: true,
    message: 'Informe o id de uma role válida.',
  })
  roleIds?: string[];
}
