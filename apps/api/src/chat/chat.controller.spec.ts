import type { Response } from 'express';
import { AuthUser } from '../auth/auth.types';
import { UserRole } from '../utils/types/jwt.types';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';

describe('ChatController', () => {
  const user: AuthUser = {
    id: 'user-a',
    email: 'john@example.com',
    role: UserRole.ATHLETE,
  };
  const id = '6f1c2a4e-8b3d-4c5e-9f7a-1b2c3d4e5f60';
  const chatService = {
    listConversations: jest.fn(),
    listMessages: jest.fn(),
    send: jest.fn(),
    markRead: jest.fn(),
  };
  const controller = new ChatController(chatService as unknown as ChatService);
  const response = () => ({ setHeader: jest.fn() });

  beforeEach(() => jest.clearAllMocks());

  it('lists conversations', async () => {
    chatService.listConversations.mockResolvedValue([]);
    await expect(controller.findConversations(user)).resolves.toEqual([]);
    expect(chatService.listConversations).toHaveBeenCalledWith(user);
  });

  it('returns the messages and sets X-Next-Cursor when there is a next page', async () => {
    chatService.listMessages.mockResolvedValue({
      items: [{ id: 'm1' }],
      nextCursor: 'next',
    });
    const res = response();

    const items = await controller.findMessages(
      user,
      id,
      { limit: 10 },
      res as unknown as Response,
    );

    expect(chatService.listMessages).toHaveBeenCalledWith(id, user, {
      limit: 10,
    });
    expect(items).toEqual([{ id: 'm1' }]);
    expect(res.setHeader).toHaveBeenCalledWith('X-Next-Cursor', 'next');
  });

  it('does not set X-Next-Cursor on the last page', async () => {
    chatService.listMessages.mockResolvedValue({ items: [], nextCursor: null });
    const res = response();

    await controller.findMessages(user, id, {}, res as unknown as Response);

    expect(res.setHeader).not.toHaveBeenCalled();
  });

  it('sends a message', async () => {
    chatService.send.mockResolvedValue({ id: 'm1' });
    await controller.send(user, id, { content: 'hi' });
    expect(chatService.send).toHaveBeenCalledWith(id, user, 'hi');
  });

  it('marks a conversation as read', async () => {
    chatService.markRead.mockResolvedValue({ count: 1 });
    await controller.markRead(user, id);
    expect(chatService.markRead).toHaveBeenCalledWith(id, user);
  });
});
