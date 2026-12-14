import { Test, TestingModule } from '@nestjs/testing';

import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';
import { AuthUser } from '../auth/auth.types';
import { UserRole } from '../utils/types/jwt.types';

describe('UsersController', () => {
  let controller: UsersController;

  const usersServiceMock = {
    create: jest.fn(),
    login: jest.fn(),
    requestPasswordReset: jest.fn(),
    resetPassword: jest.fn(),
    findAll: jest.fn(),
    findOneId: jest.fn(),
    findOneAs: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const requester: AuthUser = {
    id: '3f0c2a1e-0000-4000-8000-000000000001',
    email: 'john@example.com',
    role: UserRole.ATHLETE,
  };
  const currentUser = { id: requester.id, email: requester.email } as User;

  beforeEach(async () => {
    jest.clearAllMocks();
    usersServiceMock.findOneId.mockResolvedValue(currentUser);
    usersServiceMock.findOneAs.mockResolvedValue(currentUser);

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: usersServiceMock }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('returns the authenticated user for /me', async () => {
    await expect(controller.findMe(requester)).resolves.toBe(currentUser);
    expect(usersServiceMock.findOneId).toHaveBeenCalledWith(requester.id);
  });

  it('passes the requester to the service when reading a user', async () => {
    await controller.findOne(requester.id, requester);

    expect(usersServiceMock.findOneAs).toHaveBeenCalledWith(
      requester.id,
      requester,
    );
  });

  it('passes the requester to the service when updating a user', async () => {
    await controller.update(requester.id, { username: 'new' }, requester);

    expect(usersServiceMock.update).toHaveBeenCalledWith(
      requester.id,
      { username: 'new' },
      requester,
    );
  });

  it('passes the requester to the service when deleting a user', async () => {
    await controller.remove(requester.id, requester);

    expect(usersServiceMock.remove).toHaveBeenCalledWith(
      requester.id,
      requester,
    );
  });

  it('passes the optional requester to signup', async () => {
    const dto = {
      email: 'admin@example.com',
      username: 'admin',
      password: 'password123',
      role: UserRole.ADMIN,
    };

    await controller.create(dto, undefined);

    expect(usersServiceMock.create).toHaveBeenCalledWith(dto, undefined);
  });

  it('always answers the same message when a reset link is requested', async () => {
    usersServiceMock.requestPasswordReset.mockResolvedValue(undefined);

    const response = await controller.forgotPassword({
      email: 'john@example.com',
    });

    expect(usersServiceMock.requestPasswordReset).toHaveBeenCalledWith(
      'john@example.com',
    );
    expect(response).toEqual({
      message:
        'If an account exists for this email, a reset link has been sent',
    });
  });

  it('passes the token and the new password to the service on reset', async () => {
    usersServiceMock.resetPassword.mockResolvedValue({ message: 'ok' });

    await expect(
      controller.resetPassword({ token: 'abc', password: 'N3wPassword!' }),
    ).resolves.toEqual({ message: 'ok' });

    expect(usersServiceMock.resetPassword).toHaveBeenCalledWith(
      'abc',
      'N3wPassword!',
    );
  });
});
