import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import jwt from 'jsonwebtoken';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { TokenContent, UserRole } from '../utils/types/jwt.types';
import { AuthUser } from './auth.types';

/**
 * Verifies an access token and resolves the user it belongs to.
 * Shared by the HTTP guard and the websocket gateways.
 */
@Injectable()
export class AuthTokenService {
  constructor(
    private readonly config: ConfigService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async verify(token: string | undefined | null): Promise<AuthUser | null> {
    if (!token) return null;

    let payload: TokenContent;
    try {
      payload = jwt.verify(
        token,
        this.config.getOrThrow<string>('JWT_SECRET'),
      ) as TokenContent;
    } catch {
      return null;
    }
    if (!payload?.userId) return null;

    const user = await this.userRepository.findOneBy({ id: payload.userId });
    if (!user) return null;
    return { id: user.id, email: user.email, role: user.role as UserRole };
  }

  /** Extracts the token of an `Authorization: Bearer <token>` header. */
  static bearerToken(header: string | undefined): string | null {
    const [scheme, token] = header?.split(' ') ?? [];
    return scheme === 'Bearer' && token ? token : null;
  }
}
