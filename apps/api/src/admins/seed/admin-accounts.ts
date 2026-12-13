import { isEmail } from 'class-validator';

/** Minimum password length, same rule as the public signup. */
export const ADMIN_PASSWORD_MIN_LENGTH = 8;

export interface AdminAccount {
  email: string;
  username: string;
  password: string;
}

export interface ParsedAdminAccounts {
  accounts: AdminAccount[];
  /** Problems found in the configuration. Never contains a password. */
  errors: string[];
}

/**
 * Parses the `ADMIN_ACCOUNTS` variable: a JSON array of
 * `{ "email", "username", "password" }` objects.
 *
 * Invalid entries are reported in `errors` and left out of `accounts`.
 * Emails are trimmed and lower-cased; duplicates are reported.
 */
export function parseAdminAccounts(
  raw: string | undefined,
): ParsedAdminAccounts {
  if (!raw || raw.trim() === '') {
    return { accounts: [], errors: ['ADMIN_ACCOUNTS is empty or not set'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { accounts: [], errors: ['ADMIN_ACCOUNTS is not valid JSON'] };
  }
  if (!Array.isArray(parsed)) {
    return {
      accounts: [],
      errors: ['ADMIN_ACCOUNTS must be a JSON array of accounts'],
    };
  }

  const accounts: AdminAccount[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  parsed.forEach((entry: unknown, index) => {
    const label = `entry #${index + 1}`;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      errors.push(`${label}: must be an object`);
      return;
    }
    const { email, username, password } = entry as Record<string, unknown>;

    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!isEmail(normalizedEmail)) {
      errors.push(`${label}: "email" is missing or invalid`);
      return;
    }
    const where = `${label} (${normalizedEmail})`;
    if (typeof username !== 'string' || username.trim() === '') {
      errors.push(`${where}: "username" is missing`);
      return;
    }
    if (
      typeof password !== 'string' ||
      password.length < ADMIN_PASSWORD_MIN_LENGTH
    ) {
      errors.push(
        `${where}: "password" must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters`,
      );
      return;
    }
    if (seen.has(normalizedEmail)) {
      errors.push(`${where}: duplicate email`);
      return;
    }
    seen.add(normalizedEmail);
    accounts.push({
      email: normalizedEmail,
      username: username.trim(),
      password,
    });
  });

  return { accounts, errors };
}
