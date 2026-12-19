import { Reflector } from '@nestjs/core';
import { AuthUser } from '../auth/auth.types';
import { ROLES_KEY } from '../auth/roles.decorator';
import { UserRole } from '../utils/types/jwt.types';
import { NotesController } from './notes.controller';
import { NotesService } from './notes.service';

describe('NotesController', () => {
  const user: AuthUser = {
    id: 'user-c',
    email: 'jane@example.com',
    role: UserRole.COACH,
  };
  const notesService = {
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const controller = new NotesController(
    notesService as unknown as NotesService,
  );

  beforeEach(() => jest.clearAllMocks());

  it('is restricted to coaches', () => {
    expect(new Reflector().get(ROLES_KEY, NotesController)).toEqual([
      UserRole.COACH,
    ]);
  });

  it('delegates every route to the service', async () => {
    await controller.findAll(user, 'a-1');
    await controller.create(user, 'a-1', { content: 'hi' });
    await controller.update(user, 'a-1', 'n-1', { content: 'edited' });
    await controller.remove(user, 'a-1', 'n-1');

    expect(notesService.findAll).toHaveBeenCalledWith('a-1', user);
    expect(notesService.create).toHaveBeenCalledWith('a-1', user, 'hi');
    expect(notesService.update).toHaveBeenCalledWith(
      'a-1',
      'n-1',
      user,
      'edited',
    );
    expect(notesService.remove).toHaveBeenCalledWith('a-1', 'n-1', user);
  });
});
