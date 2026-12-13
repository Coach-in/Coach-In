/**
 * Creates the team admin accounts listed in ADMIN_ACCOUNTS.
 *
 *   npm run seed:admins                 (from apps/api, reads .env)
 *   node dist/scripts/seed-admins.js    (production image)
 *
 * ADMIN_ACCOUNTS is a JSON array: [{"email":"…","username":"…","password":"…"}].
 * Existing admins are left untouched. Passwords are never printed.
 */
import { existsSync } from 'fs';
import { resolve } from 'path';
import { createDataSource } from '../database/data-source';
import { parseAdminAccounts } from '../admins/seed/admin-accounts';
import { seedAdmins } from '../admins/seed/seed-admins';

function loadEnvFile(): void {
  const path = resolve(process.cwd(), '.env');
  // Variables already set in the environment win over the file.
  if (existsSync(path)) process.loadEnvFile(path);
}

async function main(): Promise<number> {
  loadEnvFile();

  const { accounts, errors } = parseAdminAccounts(process.env.ADMIN_ACCOUNTS);
  for (const error of errors) console.error(`[config] ${error}`);
  if (accounts.length === 0) {
    console.error('No valid admin account to create.');
    return 1;
  }

  const dataSource = createDataSource();
  await dataSource.initialize();
  try {
    const report = await seedAdmins(dataSource, accounts);
    for (const email of report.created) console.log(`created   ${email}`);
    for (const email of report.existing) console.log(`existing  ${email}`);
    for (const { email, reason } of report.failed) {
      console.error(`failed    ${email}: ${reason}`);
    }
    console.log(
      `${report.created.length} created, ${report.existing.length} already admin, ${report.failed.length + errors.length} error(s)`,
    );
    return report.failed.length + errors.length > 0 ? 1 : 0;
  } finally {
    await dataSource.destroy();
  }
}

main()
  .then((code) => process.exit(code))
  .catch((error: Error) => {
    console.error(`seed:admins failed: ${error.message}`);
    process.exit(1);
  });
