import { User } from '../entities/user.entity';
import { UserReturn } from '../types/user.types';

export interface UserRepository {
  getOneUserById(id: string): Promise<User | null>;

  getOneUserByEmail(email: string): Promise<User | null>;

  getManyUsersPaginated(
    take: number,
    includeInactive: boolean,
    cursor?: string,
  ): Promise<UserReturn[] | []>;

  createUser(user: User, roleIds: string[]): Promise<User>;

  updateUser(user: User): Promise<User>;

  deleteUser(
    id: string,
    deletedAt: Date,
    terminationDate: Date | null,
  ): Promise<void>;
}
