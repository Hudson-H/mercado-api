import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthenticatedUser, JwtPayload } from './types/auth.types';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  login(user: AuthenticatedUser): { access_token: string } {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
