import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateRoleDto {
  @IsString()
  @MaxLength(30, {
    message: 'O nome da role deve ter no máximo 30 caracteres.',
  })
  @MinLength(1, { message: 'O nome da role é obrigatório.' })
  name!: string;

  @IsString()
  @MaxLength(100, {
    message: 'A descrição da role deve ter no máximo 100 caracteres.',
  })
  @MinLength(1, { message: 'A descrição da role é obrigatória.' })
  description!: string;
}
