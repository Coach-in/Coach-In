import { ForbiddenException } from '@nestjs/common';
import type { Namespace } from 'socket.io';
import { AuthTokenService } from '../auth/auth-token.service';
import { AuthUser } from '../auth/auth.types';
import { UserRole } from '../utils/types/jwt.types';
import { CHAT_EVENTS, ChatRealtime, userRoom } from './chat-realtime.service';
import { ChatGateway, UNAUTHORIZED_MESSAGE } from './chat.gateway';
import { ChatService } from './chat.service';

describe('ChatGateway', () => {
  const user: AuthUser = {
    id: 'user-a',
    email: 'john@example.com',
    role: UserRole.ATHLETE,
  };
  const conversationId = '6f1c2a4e-8b3d-4c5e-9f7a-1b2c3d4e5f60';

  const tokens = { verify: jest.fn() };
  const chatService = { send: jest.fn(), markRead: jest.fn() };
  const realtime = { attach: jest.fn() };
  let gateway: ChatGateway;

  const socket = (
    handshake: { auth?: object; headers?: object } = {},
    data: { user?: AuthUser } = {},
  ) => ({
    id: 'socket-1',
    handshake: { auth: {}, headers: {}, ...handshake },
    data,
    emit: jest.fn(),
    disconnect: jest.fn(),
    join: jest.fn(),
  });
  type FakeSocket = ReturnType<typeof socket>;
  const asSocket = (s: FakeSocket) =>
    s as unknown as Parameters<ChatGateway['handleConnection']>[0];

  beforeEach(() => {
    jest.clearAllMocks();
    gateway = new ChatGateway(
      tokens as unknown as AuthTokenService,
      chatService as unknown as ChatService,
      realtime as unknown as ChatRealtime,
    );
  });

  describe('afterInit / authentication middleware', () => {
    type Middleware = (socket: unknown, next: (error?: Error) => void) => void;
    let middleware: Middleware;
    const server = {
      use: jest.fn((fn: Middleware) => {
        middleware = fn;
      }),
    };
    const runMiddleware = (client: FakeSocket) =>
      new Promise<Error | undefined>((resolve) => middleware(client, resolve));

    beforeEach(() => {
      gateway.afterInit(server as unknown as Namespace);
    });

    it('attaches the namespace to the realtime bridge', () => {
      expect(realtime.attach).toHaveBeenCalledWith(server);
      expect(server.use).toHaveBeenCalled();
    });

    it('accepts a valid handshake token and stores the user', async () => {
      tokens.verify.mockResolvedValue(user);
      const client = socket({ auth: { token: 'good' } });

      await expect(runMiddleware(client)).resolves.toBeUndefined();

      expect(tokens.verify).toHaveBeenCalledWith('good');
      expect(client.data.user).toEqual(user);
    });

    it('accepts a bearer Authorization header', async () => {
      tokens.verify.mockResolvedValue(user);
      const client = socket({ headers: { authorization: 'Bearer header' } });

      await runMiddleware(client);

      expect(tokens.verify).toHaveBeenCalledWith('header');
    });

    it.each([
      ['no token', {}],
      ['an invalid token', { auth: { token: 'bad' } }],
    ])('refuses the connection with %s', async (_label, handshake) => {
      tokens.verify.mockResolvedValue(null);
      const client = socket(handshake);

      const error = await runMiddleware(client);

      expect(error?.message).toBe(UNAUTHORIZED_MESSAGE);
      expect(client.data.user).toBeUndefined();
    });

    it('refuses the connection when the lookup fails', async () => {
      tokens.verify.mockRejectedValue(new Error('db down'));

      const error = await runMiddleware(socket({ auth: { token: 'x' } }));

      expect(error?.message).toBe(UNAUTHORIZED_MESSAGE);
    });
  });

  describe('handleConnection', () => {
    it("joins the authenticated user's room", async () => {
      const client = socket({}, { user });

      await gateway.handleConnection(asSocket(client));

      expect(client.join).toHaveBeenCalledWith(userRoom(user.id));
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it('disconnects a socket without user', async () => {
      const client = socket();

      await gateway.handleConnection(asSocket(client));

      expect(client.emit).toHaveBeenCalledWith(
        CHAT_EVENTS.error,
        expect.objectContaining({ status: 401 }),
      );
      expect(client.disconnect).toHaveBeenCalledWith(true);
      expect(client.join).not.toHaveBeenCalled();
    });
  });

  describe('message:send', () => {
    it('sends and acks the message', async () => {
      const view = { id: 'msg-1' };
      chatService.send.mockResolvedValue(view);
      const client = socket({}, { user });

      const ack = await gateway.onSend(asSocket(client), {
        conversationId,
        content: '  hi ',
      });

      expect(chatService.send).toHaveBeenCalledWith(conversationId, user, 'hi');
      expect(ack).toEqual({ ok: true, data: view });
    });

    it('acks 401 for a socket that is not authenticated', async () => {
      const ack = await gateway.onSend(asSocket(socket()), {
        conversationId,
        content: 'hi',
      });
      expect(ack).toEqual(expect.objectContaining({ ok: false, status: 401 }));
      expect(chatService.send).not.toHaveBeenCalled();
    });

    it.each([
      ['a missing payload', undefined],
      ['an invalid conversation id', { conversationId: 'nope', content: 'hi' }],
      ['empty content', { conversationId, content: '   ' }],
      ['an unknown field', { conversationId, content: 'hi', extra: 1 }],
    ])('acks 400 for %s', async (_label, body) => {
      const ack = await gateway.onSend(asSocket(socket({}, { user })), body);
      expect(ack).toEqual(expect.objectContaining({ ok: false, status: 400 }));
      expect(chatService.send).not.toHaveBeenCalled();
    });

    it('maps HTTP errors of the service to the ack', async () => {
      chatService.send.mockRejectedValue(
        new ForbiddenException('not your conversation'),
      );

      const ack = await gateway.onSend(asSocket(socket({}, { user })), {
        conversationId,
        content: 'hi',
      });

      expect(ack).toEqual({
        ok: false,
        status: 403,
        error: 'not your conversation',
      });
    });

    it('hides unexpected errors behind a 500', async () => {
      chatService.send.mockRejectedValue(new Error('db password in here'));

      const ack = await gateway.onSend(asSocket(socket({}, { user })), {
        conversationId,
        content: 'hi',
      });

      expect(ack).toEqual({
        ok: false,
        status: 500,
        error: 'Internal server error',
      });
    });
  });

  describe('conversation:read', () => {
    it('marks the conversation as read', async () => {
      const receipt = { conversationId, count: 1 };
      chatService.markRead.mockResolvedValue(receipt);

      const ack = await gateway.onRead(asSocket(socket({}, { user })), {
        conversationId,
      });

      expect(chatService.markRead).toHaveBeenCalledWith(conversationId, user);
      expect(ack).toEqual({ ok: true, data: receipt });
    });
  });
});
