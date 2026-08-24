import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from '../../../src/auth/strategies/jwt.strategy';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;

  beforeEach(() => {
    const configService = {
      get: jest.fn().mockReturnValue('test-secret'),
    } as unknown as ConfigService;

    strategy = new JwtStrategy(configService);
  });

  it('maps the JWT payload into the authenticated user shape', () => {
    const result = strategy.validate({
      sub: 'user-1',
      email: 'user@test.com',
    });

    expect(result).toEqual({
      id: 'user-1',
      email: 'user@test.com',
    });
  });
});
