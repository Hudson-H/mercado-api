import { PickType } from '@nestjs/mapped-types';
import { UpdateUserDto } from './update-user.dto';

export class UpdateMeDto extends PickType(UpdateUserDto, [
  'username',
  'phone',
] as const) {}
