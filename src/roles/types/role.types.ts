import { Role } from '../entities/role.entity';

export type RoleReturn = Pick<Role, 'id' | 'name' | 'description'>;
