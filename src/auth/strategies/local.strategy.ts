import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import * as bcrypt from 'bcrypt';
import type { Role } from '../../roles/entities/role.entity';
import type { RoleRepository } from '../../roles/repositories/roles.repository';
import { ROLES_REPOSITORY } from '../../roles/repositories/roles.repository.token';
import type { UserRepository } from '../../users/repositories/users.repository';
import { USERS_REPOSITORY } from '../../users/repositories/users.repository.token';
import { AuthenticatedUser } from '../types/auth.types';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly userRepository: UserRepository,
    @Inject(ROLES_REPOSITORY)
    private readonly roleRepository: RoleRepository,
  ) {
    super({ usernameField: 'email' });
  }

  async validate(email: string, password: string): Promise<AuthenticatedUser> {
    const user = await this.userRepository.getOneUserByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches || user.deletedAt) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const roles: Role[] = await this.roleRepository.getManyRolesByUserId(
      user.id!,
    );

    return {
      id: user.id!,
      email: user.email,
      roles: roles.map((role) => role.name),
    };
  }
}
