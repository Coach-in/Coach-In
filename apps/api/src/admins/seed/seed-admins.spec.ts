import bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { UserRole } from '../../utils/types/jwt.types';
import { Admin } from '../entities/admin.entity';
import { seedAdmins } from './seed-admins';

describe('seedAdmins', () => {
  const account = {
    email: 'kerwan@example.com',
    username: 'kerwan',
    password: 'longenough',
  };

  const users = {
    findOne: jest.fn(),
    create: jest.fn((input: Partial<User>) => input),
    save: jest.fn((input: Partial<User>) =>
      Promise.resolve({ id: 'user-new', ...input }),
    ),
  };
  const admins = {
    findOne: jest.fn(),
    create: jest.fn((input: Partial<Admin>) => input),
    save: jest.fn((input: Partial<Admin>) =>
      Promise.resolve({ id: 'admin-new', ...input }),
    ),
  };
  const manager = {
    getRepository: jest.fn((entity: unknown) =>
      entity === User ? users : admins,
    ),
  };
  const dataSource = {
    transaction: jest.fn((work: (m: typeof manager) => Promise<unknown>) =>
      work(manager),
    ),
  } as unknown as DataSource;

  beforeEach(() => {
    jest.clearAllMocks();
    users.findOne.mockResolvedValue(null);
    admins.findOne.mockResolvedValue(null);
  });

  it('creates a missing admin with a hashed password and an admin profile', async () => {
    const report = await seedAdmins(dataSource, [account]);

    expect(report).toEqual({
      created: ['kerwan@example.com'],
      existing: [],
      failed: [],
    });
    const saved = users.create.mock.calls[0][0];
    expect(saved).toEqual(
      expect.objectContaining({
        email: 'kerwan@example.com',
        username: 'kerwan',
        role: UserRole.ADMIN,
      }),
    );
    expect(saved.password).not.toBe('longenough');
    await expect(
      bcrypt.compare('longenough', saved.password as string),
    ).resolves.toBe(true);
    expect(admins.create).toHaveBeenCalledWith({
      user: expect.objectContaining({ id: 'user-new' }) as User,
    });
  });

  it('leaves an existing admin untouched', async () => {
    users.findOne.mockResolvedValue({
      id: 'user-1',
      email: account.email,
      role: UserRole.ADMIN,
    });
    admins.findOne.mockResolvedValue({ id: 'admin-1' });

    const report = await seedAdmins(dataSource, [account]);

    expect(report.existing).toEqual(['kerwan@example.com']);
    expect(users.save).not.toHaveBeenCalled();
    expect(admins.save).not.toHaveBeenCalled();
  });

  it('repairs a missing admin profile without touching the user', async () => {
    const user = { id: 'user-1', email: account.email, role: UserRole.ADMIN };
    users.findOne.mockResolvedValue(user);

    const report = await seedAdmins(dataSource, [account]);

    expect(report.existing).toEqual(['kerwan@example.com']);
    expect(users.save).not.toHaveBeenCalled();
    expect(admins.save).toHaveBeenCalledWith({ user });
  });

  it('refuses to promote a coach or athlete account', async () => {
    users.findOne.mockResolvedValue({
      id: 'user-1',
      email: account.email,
      role: UserRole.COACH,
    });

    const report = await seedAdmins(dataSource, [account]);

    expect(report.failed).toEqual([
      {
        email: 'kerwan@example.com',
        reason: 'email already used by a coach account',
      },
    ]);
    expect(users.save).not.toHaveBeenCalled();
    expect(admins.save).not.toHaveBeenCalled();
  });

  it('reports a database error and continues with the next account', async () => {
    users.save.mockRejectedValueOnce(new Error('connection lost'));

    const report = await seedAdmins(dataSource, [
      account,
      { ...account, email: 'celian@example.com' },
    ]);

    expect(report.failed).toEqual([
      { email: 'kerwan@example.com', reason: 'connection lost' },
    ]);
    expect(report.created).toEqual(['celian@example.com']);
  });
});
