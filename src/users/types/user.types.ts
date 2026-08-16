import { User } from '../entities/user.entity';

export type UserReturn = Omit<User, 'password' | 'email'>;
