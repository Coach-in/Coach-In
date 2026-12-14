import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import { MailService } from './mail.service';

jest.mock('nodemailer');

describe('MailService', () => {
  const sendMail = jest.fn();
  const createTransportMock = createTransport as jest.Mock;

  const message = {
    to: 'john@example.com',
    subject: 'Subject',
    html: '<p>Hello</p>',
    text: 'Hello',
  };

  const build = (env: Record<string, string | undefined>) =>
    new MailService({
      get: jest.fn((key: string) => env[key]),
    } as unknown as ConfigService);

  beforeEach(() => {
    jest.clearAllMocks();
    sendMail.mockResolvedValue({});
    createTransportMock.mockReturnValue({ sendMail });
  });

  it('does not create a transport nor throw when SMTP is not configured', async () => {
    const service = build({});

    await expect(service.send(message)).resolves.toBe(false);

    expect(createTransportMock).not.toHaveBeenCalled();
  });

  it('sends the message from the authenticated account', async () => {
    const service = build({
      MAIL_HOST: 'smtp.example.com',
      MAIL_USER: 'sender@example.com',
      MAIL_PASSWORD: 'secret',
    });

    await expect(service.send(message)).resolves.toBe(true);

    expect(sendMail).toHaveBeenCalledWith({
      from: { name: "Coach'In", address: 'sender@example.com' },
      ...message,
    });
  });

  it('prefers MAIL_FROM when it is set', async () => {
    const service = build({
      MAIL_HOST: 'smtp.example.com',
      MAIL_USER: 'sender@example.com',
      MAIL_PASSWORD: 'secret',
      MAIL_FROM: "Coach'In <hello@example.com>",
    });

    await service.send(message);

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ from: "Coach'In <hello@example.com>" }),
    );
  });

  it('uses implicit TLS on port 465 and credentials from the environment', () => {
    build({
      MAIL_HOST: 'smtp.example.com',
      MAIL_PORT: '465',
      MAIL_USER: 'sender@example.com',
      MAIL_PASSWORD: 'secret',
    });

    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.example.com',
        port: 465,
        secure: true,
        auth: { user: 'sender@example.com', pass: 'secret' },
        disableFileAccess: true,
        disableUrlAccess: true,
      }),
    );
  });

  it('requires STARTTLS in production when the connection is not secure', () => {
    build({
      NODE_ENV: 'production',
      MAIL_HOST: 'smtp.example.com',
      MAIL_PORT: '587',
      MAIL_USER: 'sender@example.com',
      MAIL_PASSWORD: 'secret',
    });

    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({ port: 587, secure: false, requireTLS: true }),
    );
  });

  it('falls back to the default port when MAIL_PORT is invalid', () => {
    build({ MAIL_HOST: 'smtp.example.com', MAIL_PORT: 'abc' });

    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({ port: 465 }),
    );
  });

  it('swallows transport failures and reports them as not sent', async () => {
    sendMail.mockRejectedValue(new Error('connection refused'));
    const service = build({ MAIL_HOST: 'smtp.example.com' });

    await expect(service.send(message)).resolves.toBe(false);
  });

  it('renders the password reset template before sending', async () => {
    const service = build({ MAIL_HOST: 'smtp.example.com' });

    await service.sendPasswordReset('john@example.com', {
      username: 'john',
      resetUrl: 'https://front.example.com/reset-password?token=abc',
      expiresInMinutes: 30,
    });

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'john@example.com',
        subject: "Coach'In - Réinitialisation de votre mot de passe",
        html: expect.stringContaining('token=abc') as string,
        text: expect.stringContaining('token=abc') as string,
      }),
    );
  });
});
