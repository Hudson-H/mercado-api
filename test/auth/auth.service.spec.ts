import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../../src/auth/auth.service';
import { AuthenticatedUser } from '../../src/auth/types/auth.types';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: jest.Mocked<Pick<JwtService, 'sign'>>;

  const authenticatedUser: AuthenticatedUser = {
    id: 'user-id',
    email: 'usuario@email.com',
    roles: ['ADMIN'],
  };

  beforeEach(async () => {
    jwtService = { sign: jest.fn().mockReturnValue('token-assinado') };

    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService, { provide: JwtService, useValue: jwtService }],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('login', () => {
    it('devolve o access_token assinado pelo JwtService', () => {
      expect(service.login(authenticatedUser)).toEqual({
        access_token: 'token-assinado',
      });
    });

    it('monta o payload com sub, email e roles do usuário', () => {
      service.login(authenticatedUser);

      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'user-id',
        email: 'usuario@email.com',
        roles: ['ADMIN'],
      });
    });

    it('preserva todas as roles do usuário no payload', () => {
      service.login({ ...authenticatedUser, roles: ['ADMIN', 'MANAGER'] });

      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ roles: ['ADMIN', 'MANAGER'] }),
      );
    });

    it('assina o token com roles vazias quando o usuário não possui role', () => {
      service.login({ ...authenticatedUser, roles: [] });

      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ roles: [] }),
      );
    });

    it('não coloca nenhum outro dado do usuário no payload', () => {
      service.login(authenticatedUser);

      const [payload] = jwtService.sign.mock.calls[0] as [
        Record<string, unknown>,
      ];

      expect(Object.keys(payload).sort()).toEqual(['email', 'roles', 'sub']);
    });
  });
});
