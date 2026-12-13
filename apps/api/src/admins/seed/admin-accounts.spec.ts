import { parseAdminAccounts } from './admin-accounts';

describe('parseAdminAccounts', () => {
  const valid = {
    email: ' Kerwan@Example.com ',
    username: ' kerwan ',
    password: 'longenough',
  };

  it('parses and normalizes valid accounts', () => {
    const { accounts, errors } = parseAdminAccounts(
      JSON.stringify([valid, { ...valid, email: 'celian@example.com' }]),
    );

    expect(errors).toEqual([]);
    expect(accounts).toEqual([
      {
        email: 'kerwan@example.com',
        username: 'kerwan',
        password: 'longenough',
      },
      {
        email: 'celian@example.com',
        username: 'kerwan',
        password: 'longenough',
      },
    ]);
  });

  it.each([
    ['missing', undefined, 'ADMIN_ACCOUNTS is empty or not set'],
    ['blank', '  ', 'ADMIN_ACCOUNTS is empty or not set'],
    ['not JSON', '{oops', 'ADMIN_ACCOUNTS is not valid JSON'],
    [
      'not an array',
      '{"email":"a@b.co"}',
      'ADMIN_ACCOUNTS must be a JSON array of accounts',
    ],
  ])('rejects a %s value', (_label, raw, message) => {
    expect(parseAdminAccounts(raw)).toEqual({
      accounts: [],
      errors: [message],
    });
  });

  it('reports invalid entries and keeps the valid ones', () => {
    const { accounts, errors } = parseAdminAccounts(
      JSON.stringify([
        'nope',
        { ...valid, email: 'not-an-email' },
        { ...valid, email: 'a@example.com', username: '' },
        { ...valid, email: 'b@example.com', password: 'short' },
        valid,
        { ...valid, email: 'KERWAN@example.com' },
      ]),
    );

    expect(accounts.map((a) => a.email)).toEqual(['kerwan@example.com']);
    expect(errors).toEqual([
      'entry #1: must be an object',
      'entry #2: "email" is missing or invalid',
      'entry #3 (a@example.com): "username" is missing',
      'entry #4 (b@example.com): "password" must be at least 8 characters',
      'entry #6 (kerwan@example.com): duplicate email',
    ]);
  });

  it('never puts a password in an error', () => {
    const { errors } = parseAdminAccounts(
      JSON.stringify([{ ...valid, password: 'secret1' }]),
    );
    expect(errors.join(' ')).not.toContain('secret1');
  });
});
