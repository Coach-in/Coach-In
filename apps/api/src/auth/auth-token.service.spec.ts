import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../utils/types/jwt.types';
import { AuthTokenService } from './auth-token.service';

describe('AuthTokenService', () => {
  const secret = 'unit-test-secret';
  const storedUser = {
    id: 'user-1',
    email: 'jane@example.com',
    role: UserRole.COACH,
  } as User;
  const userRepository = { findOneBy: jest.fn() };
  const service = new AuthTokenService(
    { getOrThrow: () => secret } as unknown as ConfigService,
    userRepository as unknown as Repository<User>,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    userRepository.findOneBy.mockResolvedValue(storedUser);
  });

  it('resolves the user of a valid token', async () => {
    const token = jwt.sign({ userId: storedUser.id }, secret);
    await expect(service.verify(token)).resolves.toEqual({
      id: storedUser.id,
      email: storedUser.email,
      role: UserRole.COACH,
    });
  });

  it.each([
    ['a missing token', undefined],
    ['garbage', 'garbage'],
    ['another secret', jwt.sign({ userId: 'user-1' }, 'other')],
    [
      'an expired token',
      jwt.sign({ userId: 'user-1' }, secret, { expiresIn: -10 }),
    ],
  ])('returns null for %s', async (_label, token) => {
    await expect(service.verify(token)).resolves.toBeNull();
  });

  it('returns null without querying for a token without userId', async () => {
    const token = jwt.sign({ email: 'jane@example.com' }, secret);
    await expect(service.verify(token)).resolves.toBeNull();
    expect(userRepository.findOneBy).not.toHaveBeenCalled();
  });

  it('returns null when the user no longer exists', async () => {
    userRepository.findOneBy.mockResolvedValue(null);
    const token = jwt.sign({ userId: 'gone' }, secret);
    await expect(service.verify(token)).resolves.toBeNull();
  });

  it.each([
    ['Bearer abc', 'abc'],
    ['Basic abc', null],
    ['Bearer', null],
    [undefined, null],
  ])('extracts the bearer token of %p', (header, expected) => {
    expect(AuthTokenService.bearerToken(header)).toBe(expected);
  });
});
