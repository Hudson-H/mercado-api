import { OmitType, PartialType } from '@nestjs/mapped-types';
import { SignUpDto } from './sign-up.dto';

export class UpdateUserDto extends PartialType(
  OmitType(SignUpDto, ['password', 'roleIds'] as const),
) {}
