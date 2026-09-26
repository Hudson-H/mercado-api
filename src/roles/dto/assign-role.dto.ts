import { IsUUID } from 'class-validator';

export class AssignRoleDto {
  @IsUUID(undefined, { message: 'Informe o id de uma role válida.' })
  roleId!: string;
}
