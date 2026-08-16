import { User } from '../entities/user.entity';
import { UserReturn } from '../types/user.types';

export interface UserRepository {
  getOneUserById(id: string): Promise<User | null>;

  getOneUserByEmail(email: string): Promise<User | null>;

  getManyUsersPaginated(
    take: number,
    cursor?: string,
  ): Promise<UserReturn[] | []>;

  createUser(usuario: User): Promise<User>;
}
