import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';
import type { Address } from 'nodemailer/lib/mailer';
import {
  PasswordResetMailData,
  RenderedMail,
  renderPasswordResetMail,
} from './templates';

const DEFAULT_SMTP_PORT = 465;
const SMTP_TIMEOUT_MS = 10000;
const SENDER_NAME = "Coach'In";

export interface MailMessage extends RenderedMail {
  to: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string | Address;

  constructor(private readonly config: ConfigService) {
    const user = this.config.get<string>('MAIL_USER');
    this.from =
      this.config.get<string>('MAIL_FROM') ||
      (user
        ? { name: SENDER_NAME, address: user }
        : { name: SENDER_NAME, address: 'no-reply@coachin.local' });
    this.transporter = this.createTransporter(user);
  }

  async send(message: MailMessage): Promise<boolean> {
    if (!this.transporter) {
      this.logger.warn(
        `Mail transport is not configured, "${message.subject}" was not sent`,
      );
      return false;
    }

    try {
      await this.transporter.sendMail({ from: this.from, ...message });
      this.logger.log(`Mail "${message.subject}" sent`);
      return true;
    } catch (err) {
      this.logger.error(
        `Failed to send mail "${message.subject}": ${err instanceof Error ? err.message : String(err)}`,
      );
      return false;
    }
  }

  sendPasswordReset(to: string, data: PasswordResetMailData): Promise<boolean> {
    return this.send({ to, ...renderPasswordResetMail(data) });
  }

  private createTransporter(user?: string): Transporter | null {
    const host = this.config.get<string>('MAIL_HOST');
    if (!host) return null;

    const port = this.port();
    const secureFlag = this.config.get<string>('MAIL_SECURE');
    const secure = secureFlag ? secureFlag === 'true' : port === 465;
    const password = this.config.get<string>('MAIL_PASSWORD');
    const production = this.config.get<string>('NODE_ENV') === 'production';

    return createTransport({
      host,
      port,
      secure,
      requireTLS: production && !secure,
      auth: user && password ? { user, pass: password } : undefined,
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: SMTP_TIMEOUT_MS,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
  }

  private port(): number {
    const value = Number(this.config.get<string>('MAIL_PORT'));
    return Number.isInteger(value) && value > 0 ? value : DEFAULT_SMTP_PORT;
  }
}
