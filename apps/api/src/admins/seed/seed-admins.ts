import bcrypt from 'bcrypt';
import { DataSource, Raw } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { UserRole } from '../../utils/types/jwt.types';
import { Admin } from '../entities/admin.entity';
import { AdminAccount } from './admin-accounts';

const BCRYPT_ROUNDS = 10;

export interface SeedAdminsReport {
  created: string[];
  /** Already admins: left untouched (password included). */
  existing: string[];
  failed: { email: string; reason: string }[];
}

/**
 * Creates the missing admin accounts. Idempotent: an email that already
 * belongs to an admin is skipped and its password is never changed. An email
 * used by a coach or athlete is reported, not promoted.
 */
export async function seedAdmins(
  dataSource: DataSource,
  accounts: AdminAccount[],
): Promise<SeedAdminsReport> {
  const report: SeedAdminsReport = { created: [], existing: [], failed: [] };

  for (const account of accounts) {
    try {
      await dataSource.transaction(async (manager) => {
        const users = manager.getRepository(User);
        const admins = manager.getRepository(Admin);

        const existing = await users.findOne({
          where: {
            email: Raw((alias) => `LOWER(${alias}) = :email`, {
              email: account.email,
            }),
          },
        });

        if (existing) {
          if ((existing.role as UserRole) !== UserRole.ADMIN) {
            report.failed.push({
              email: account.email,
              reason: `email already used by a ${existing.role} account`,
            });
            return;
          }
          const profile = await admins.findOne({
            where: { user: { id: existing.id } },
          });
          if (!profile) await admins.save(admins.create({ user: existing }));
          report.existing.push(account.email);
          return;
        }

        const user = await users.save(
          users.create({
            email: account.email,
            username: account.username,
            role: UserRole.ADMIN,
            password: await bcrypt.hash(account.password, BCRYPT_ROUNDS),
          }),
        );
        await admins.save(admins.create({ user }));
        report.created.push(account.email);
      });
    } catch (error) {
      report.failed.push({
        email: account.email,
        reason: (error as Error).message,
      });
    }
  }

  return report;
}
