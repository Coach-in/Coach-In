import { HttpException, Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import type { Namespace, Socket } from 'socket.io';
import { AuthTokenService } from '../auth/auth-token.service';
import type { AuthUser } from '../auth/auth.types';
import { CHAT_EVENTS, ChatRealtime, userRoom } from './chat-realtime.service';
import { ChatService, MessageView, ReadReceipt } from './chat.service';
import { SocketReadDto, SocketSendMessageDto } from './dto/socket-message.dto';

export type ChatAck<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

interface ChatSocketData {
  user?: AuthUser;
}

type ChatSocket = Socket<any, any, any, ChatSocketData>;

export const UNAUTHORIZED_MESSAGE = 'Token is missing or invalid';

/**
 * Live chat on the `/chat` namespace.
 *
 * Connect with the access token in the handshake: `io(url + '/chat', { auth: { token } })`
 * (an `Authorization: Bearer` header also works). The token is checked by a
 * namespace middleware before the connection is accepted, so a bad token
 * surfaces client-side as `connect_error` with `UNAUTHORIZED_MESSAGE`.
 */
@WebSocketGateway({ namespace: '/chat' })
export class ChatGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly tokens: AuthTokenService,
    private readonly chatService: ChatService,
    private readonly realtime: ChatRealtime,
  ) {}

  afterInit(server: Namespace): void {
    this.realtime.attach(server);
    server.use((socket: ChatSocket, next: (error?: Error) => void) => {
      this.authenticate(socket)
        .then((user) => {
          if (!user) return next(new Error(UNAUTHORIZED_MESSAGE));
          socket.data.user = user;
          next();
        })
        .catch((error: Error) => {
          this.logger.error(`[auth] ${error.message}`);
          next(new Error(UNAUTHORIZED_MESSAGE));
        });
    });
  }

  async handleConnection(client: ChatSocket): Promise<void> {
    const user = client.data.user;
    if (!user) {
      // Only reachable if the middleware was bypassed.
      client.emit(CHAT_EVENTS.error, {
        status: 401,
        error: UNAUTHORIZED_MESSAGE,
      });
      client.disconnect(true);
      return;
    }
    await client.join(userRoom(user.id));
    this.logger.debug(`[connect] userId=${user.id} socket=${client.id}`);
  }

  private authenticate(socket: ChatSocket): Promise<AuthUser | null> {
    const auth = socket.handshake.auth as { token?: unknown } | undefined;
    const token =
      typeof auth?.token === 'string'
        ? auth.token
        : AuthTokenService.bearerToken(socket.handshake.headers.authorization);
    return this.tokens.verify(token);
  }

  @SubscribeMessage(CHAT_EVENTS.send)
  async onSend(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() body: unknown,
  ): Promise<ChatAck<MessageView>> {
    return this.handle(client, SocketSendMessageDto, body, (user, dto) =>
      this.chatService.send(dto.conversationId, user, dto.content),
    );
  }

  @SubscribeMessage(CHAT_EVENTS.read)
  async onRead(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() body: unknown,
  ): Promise<ChatAck<ReadReceipt>> {
    return this.handle(client, SocketReadDto, body, (user, dto) =>
      this.chatService.markRead(dto.conversationId, user),
    );
  }

  /** Authenticates, validates the payload and maps errors to an ack. */
  private async handle<D extends object, T>(
    client: ChatSocket,
    dtoClass: new () => D,
    body: unknown,
    action: (user: AuthUser, dto: D) => Promise<T>,
  ): Promise<ChatAck<T>> {
    const user = client.data.user;
    if (!user) {
      return { ok: false, status: 401, error: UNAUTHORIZED_MESSAGE };
    }

    const dto = plainToInstance(
      dtoClass,
      body && typeof body === 'object' ? body : {},
    );
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    if (errors.length > 0) {
      const error = errors
        .flatMap((e) => Object.values(e.constraints ?? {}))
        .join(', ');
      return { ok: false, status: 400, error: error || 'Invalid payload' };
    }

    try {
      return { ok: true, data: await action(user, dto) };
    } catch (error) {
      if (error instanceof HttpException) {
        return { ok: false, status: error.getStatus(), error: error.message };
      }
      this.logger.error(
        `[handle] Unexpected error for userId=${user.id}: ${(error as Error).message}`,
      );
      return { ok: false, status: 500, error: 'Internal server error' };
    }
  }
}
