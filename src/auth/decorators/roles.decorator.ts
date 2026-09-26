import { SetMetadata } from '@nestjs/common';
import { RoleName } from '../../common/types/role.types';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: RoleName[]) => SetMetadata(ROLES_KEY, roles);
