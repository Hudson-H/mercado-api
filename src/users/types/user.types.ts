import { RoleReturn } from '../../roles/types/role.types';
import { EmployeeInformation } from '../entities/employee-information.entity';
import { User } from '../entities/user.entity';

export type UserReturn = Omit<User, 'password' | 'email'>;

export type UserProfile = Omit<User, 'password'> & { roles: RoleReturn[] };

export type EmployeeInformationChanges = Partial<
  Pick<
    EmployeeInformation,
    'name' | 'phone' | 'birthDate' | 'hireDate' | 'terminationDate'
  >
>;

export type UserChanges = Partial<Pick<User, 'username' | 'email'>> &
  EmployeeInformationChanges;

export type MyUserChanges = Partial<Pick<User, 'username'>> &
  Pick<EmployeeInformationChanges, 'phone'>;
