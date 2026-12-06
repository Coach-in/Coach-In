import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FindOperator } from 'typeorm';
import { Athlete } from '../athletes/entities/athlete.entity';
import { AuthUser } from '../auth/auth.types';
import { Coach } from '../coachs/entities/coach.entity';
import { NotificationType } from '../notifications/entities/notification.entity';
import { NotificationsService } from '../notifications/notifications.service';
import {
  Relationship,
  RelationshipStatus,
} from '../relationships/entities/relationship.entity';
import { User } from '../users/entities/user.entity';
import { decodeCursor, encodeCursor } from '../utils/cursor';
import { UserRole } from '../utils/types/jwt.types';
import { CHAT_EVENTS, ChatRealtime } from './chat-realtime.service';
import { ChatService, MESSAGE_MAX_LENGTH } from './chat.service';
import { Message } from './entities/message.entity';

describe('ChatService', () => {
  let service: ChatService;

  const athleteUser = {
    id: 'user-a',
    username: 'john',
    role: 'athlete',
  } as User;
  const coachUser = { id: 'user-c', username: 'jane', role: 'coach' } as User;
  const athlete = { id: 'ath-1', user: athleteUser } as Athlete;
  const coach = { id: 'coach-1', user: coachUser } as Coach;

  const auth = (id: string, role: UserRole): AuthUser => ({
    id,
    email: `${id}@example.com`,
    role,
  });
  const athleteAuth = auth(athleteUser.id, UserRole.ATHLETE);
  const coachAuth = auth(coachUser.id, UserRole.COACH);
  const strangerAuth = auth('user-x', UserRole.COACH);
  const adminAuth = auth('user-admin', UserRole.ADMIN);

  const conversationId = '6f1c2a4e-8b3d-4c5e-9f7a-1b2c3d4e5f60';

  const relationship = (
    status = RelationshipStatus.ACCEPTED,
    id = conversationId,
  ): Relationship =>
    ({
      id,
      athlete,
      coach,
      status,
      createdAt: new Date('2026-11-01T10:00:00.000Z'),
    }) as Relationship;

  const message = (
    id: string,
    sender: User,
    sentAt: string,
    readAt: Date | null = null,
  ): Message =>
    ({
      id,
      sender,
      content: `content ${id}`,
      sentAt: new Date(sentAt),
      readAt,
    }) as Message;

  const updateQuery = {
    update: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    execute: jest.fn(),
  };

  const messageRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn((input: Partial<Message>) => input),
    save: jest.fn(),
    createQueryBuilder: jest.fn(() => updateQuery),
  };
  const relationshipRepository = { findOne: jest.fn(), find: jest.fn() };
  const notificationsService = {
    hasUnread: jest.fn(),
    create: jest.fn(),
    publish: jest.fn(),
    markSeenByData: jest.fn(),
  };
  const realtime = { emitToUsers: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    relationshipRepository.findOne.mockResolvedValue(relationship());
    notificationsService.hasUnread.mockResolvedValue(false);
    notificationsService.create.mockResolvedValue({ id: 'notif-1' });
    updateQuery.execute.mockResolvedValue({ affected: 0 });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: getRepositoryToken(Message), useValue: messageRepository },
        {
          provide: getRepositoryToken(Relationship),
          useValue: relationshipRepository,
        },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: ChatRealtime, useValue: realtime },
      ],
    }).compile();

    service = module.get(ChatService);
  });

  describe('assertParticipant', () => {
    it('returns me and the peer for the athlete', async () => {
      const result = await service.assertParticipant(
        conversationId,
        athleteAuth,
      );
      expect(result.me).toBe(athleteUser);
      expect(result.peer).toBe(coachUser);
    });

    it('returns me and the peer for the coach', async () => {
      const result = await service.assertParticipant(conversationId, coachAuth);
      expect(result.me).toBe(coachUser);
      expect(result.peer).toBe(athleteUser);
    });

    it('throws 404 for an unknown conversation', async () => {
      relationshipRepository.findOne.mockResolvedValue(null);
      await expect(
        service.assertParticipant(conversationId, athleteAuth),
      ).rejects.toThrow(NotFoundException);
    });

    it.each([
      ['a stranger', strangerAuth],
      ['an admin', adminAuth],
    ])('throws 403 for %s', async (_label, requester) => {
      await expect(
        service.assertParticipant(conversationId, requester),
      ).rejects.toThrow(ForbiddenException);
    });

    it.each([RelationshipStatus.PENDING, RelationshipStatus.REFUSED])(
      'throws 403 when the relationship is %s',
      async (status) => {
        relationshipRepository.findOne.mockResolvedValue(relationship(status));
        await expect(
          service.assertParticipant(conversationId, athleteAuth),
        ).rejects.toThrow(ForbiddenException);
      },
    );
  });

  describe('listConversations', () => {
    it('lists accepted relationships with peer, last message and unread count, latest activity first', async () => {
      const quiet = relationship(RelationshipStatus.ACCEPTED, 'rel-quiet');
      const active = relationship(RelationshipStatus.ACCEPTED, 'rel-active');
      relationshipRepository.find.mockResolvedValue([quiet, active]);
      const last = message('m-1', athleteUser, '2026-11-20T08:00:00.000Z');
      messageRepository.findOne.mockImplementation(
        ({ where }: { where: { relationship: { id: string } } }) =>
          Promise.resolve(where.relationship.id === 'rel-active' ? last : null),
      );
      messageRepository.count.mockResolvedValue(3);

      const result = await service.listConversations(coachAuth);

      expect(relationshipRepository.find).toHaveBeenCalledWith({
        where: [
          {
            status: RelationshipStatus.ACCEPTED,
            athlete: { user: { id: coachAuth.id } },
          },
          {
            status: RelationshipStatus.ACCEPTED,
            coach: { user: { id: coachAuth.id } },
          },
        ],
      });
      expect(result.map((c) => c.id)).toEqual(['rel-active', 'rel-quiet']);
      expect(result[0]).toEqual({
        id: 'rel-active',
        peer: { userId: 'user-a', username: 'john', role: 'athlete' },
        lastMessage: {
          id: 'm-1',
          conversationId: 'rel-active',
          senderId: 'user-a',
          content: 'content m-1',
          sentAt: last.sentAt,
          readAt: null,
        },
        unreadCount: 3,
        createdAt: active.createdAt,
      });
      expect(result[1].lastMessage).toBeNull();
    });

    it('only counts unread messages sent by the peer', async () => {
      relationshipRepository.find.mockResolvedValue([relationship()]);
      messageRepository.findOne.mockResolvedValue(null);
      messageRepository.count.mockResolvedValue(0);

      await service.listConversations(athleteAuth);

      const where = (
        messageRepository.count.mock.calls[0] as [
          { where: { sender: { id: FindOperator<string> } } },
        ]
      )[0].where;
      expect(where.sender.id.type).toBe('not');
      expect(where.sender.id.value).toBe(athleteAuth.id);
    });
  });

  describe('listMessages', () => {
    it('checks access before reading', async () => {
      await expect(
        service.listMessages(conversationId, strangerAuth),
      ).rejects.toThrow(ForbiddenException);
      expect(messageRepository.find).not.toHaveBeenCalled();
    });

    it('returns the newest page and a cursor when there are more', async () => {
      const rows = [
        message(
          '00000000-0000-0000-0000-000000000003',
          coachUser,
          '2026-11-29T10:03:00.000Z',
        ),
        message(
          '00000000-0000-0000-0000-000000000002',
          athleteUser,
          '2026-11-29T10:02:00.000Z',
        ),
        message(
          '00000000-0000-0000-0000-000000000001',
          coachUser,
          '2026-11-29T10:01:00.000Z',
        ),
      ];
      messageRepository.find.mockResolvedValue(rows);

      const page = await service.listMessages(conversationId, athleteAuth, {
        limit: 2,
      });

      expect(messageRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { relationship: { id: conversationId } },
          order: { sentAt: 'DESC', id: 'DESC' },
          take: 3,
        }),
      );
      expect(page.items.map((m) => m.id)).toEqual([rows[0].id, rows[1].id]);
      expect(decodeCursor(page.nextCursor as string)).toEqual({
        sentAt: rows[1].sentAt,
        id: rows[1].id,
      });
    });

    it('returns no cursor on the last page and uses the default limit', async () => {
      messageRepository.find.mockResolvedValue([
        message(
          '00000000-0000-0000-0000-000000000001',
          coachUser,
          '2026-11-29T10:01:00.000Z',
        ),
      ]);

      const page = await service.listMessages(conversationId, athleteAuth);

      expect(messageRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({ take: 31 }),
      );
      expect(page.nextCursor).toBeNull();
    });

    it('continues strictly after the cursor', async () => {
      messageRepository.find.mockResolvedValue([]);
      const sentAt = new Date('2026-11-29T10:02:00.000Z');
      const id = '00000000-0000-0000-0000-000000000002';

      await service.listMessages(conversationId, athleteAuth, {
        cursor: encodeCursor(sentAt, id),
      });

      const where = (
        messageRepository.find.mock.calls[0] as [
          { where: Record<string, unknown>[] },
        ]
      )[0].where;
      expect(where).toHaveLength(2);
      expect((where[0].sentAt as FindOperator<Date>).type).toBe('lessThan');
      expect(where[1].sentAt).toEqual(sentAt);
      expect((where[1].id as FindOperator<string>).value).toBe(id);
    });

    it('rejects an invalid cursor', async () => {
      await expect(
        service.listMessages(conversationId, athleteAuth, {
          cursor: 'garbage',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('send', () => {
    const saved = (content: string) =>
      ({
        id: 'msg-1',
        sender: athleteUser,
        content,
        sentAt: new Date('2026-11-29T12:00:00.000Z'),
      }) as Message;

    beforeEach(() => {
      messageRepository.save.mockImplementation((input: Partial<Message>) =>
        Promise.resolve(saved(input.content as string)),
      );
    });

    it('stores the trimmed message, emits it to both users and notifies the peer', async () => {
      const result = await service.send(conversationId, athleteAuth, '  hi  ');

      expect(messageRepository.create).toHaveBeenCalledWith({
        relationship: expect.objectContaining({
          id: conversationId,
        }) as Relationship,
        sender: athleteUser,
        content: 'hi',
      });
      expect(result).toEqual({
        id: 'msg-1',
        conversationId,
        senderId: athleteUser.id,
        content: 'hi',
        sentAt: new Date('2026-11-29T12:00:00.000Z'),
        readAt: null,
      });
      expect(realtime.emitToUsers).toHaveBeenCalledWith(
        [athleteUser.id, coachUser.id],
        CHAT_EVENTS.newMessage,
        result,
      );
      expect(notificationsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: NotificationType.MESSAGE_RECEIVED,
          sender: athleteUser,
          receiver: coachUser,
          data: expect.objectContaining({
            conversationId,
            messageId: 'msg-1',
          }) as Record<string, unknown>,
          link: `/conversations/${conversationId}`,
        }),
      );
      expect(notificationsService.publish).toHaveBeenCalledWith({
        id: 'notif-1',
      });
    });

    it('does not stack notifications while the previous one is unread', async () => {
      notificationsService.hasUnread.mockResolvedValue(true);

      await service.send(conversationId, athleteAuth, 'again');

      expect(notificationsService.hasUnread).toHaveBeenCalledWith(
        coachUser.id,
        NotificationType.MESSAGE_RECEIVED,
        'conversationId',
        conversationId,
      );
      expect(notificationsService.create).not.toHaveBeenCalled();
      expect(realtime.emitToUsers).toHaveBeenCalled();
    });

    it('still returns the message when the notification fails', async () => {
      notificationsService.create.mockRejectedValue(new Error('db down'));

      await expect(
        service.send(conversationId, athleteAuth, 'hi'),
      ).resolves.toEqual(expect.objectContaining({ id: 'msg-1' }));
    });

    it.each([
      ['empty', '   '],
      ['too long', 'x'.repeat(MESSAGE_MAX_LENGTH + 1)],
    ])('rejects %s content', async (_label, content) => {
      await expect(
        service.send(conversationId, athleteAuth, content),
      ).rejects.toThrow(BadRequestException);
      expect(messageRepository.save).not.toHaveBeenCalled();
    });

    it('refuses a non participant', async () => {
      await expect(
        service.send(conversationId, strangerAuth, 'hi'),
      ).rejects.toThrow(ForbiddenException);
      expect(messageRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('markRead', () => {
    it("marks only the peer's unread messages and tells the peer", async () => {
      updateQuery.execute.mockResolvedValue({ affected: 2 });

      const receipt = await service.markRead(conversationId, coachAuth);

      expect(updateQuery.where).toHaveBeenCalledWith(
        'relationship_id = :conversationId',
        { conversationId },
      );
      expect(updateQuery.andWhere).toHaveBeenCalledWith(
        'sender_id != :readerId',
        { readerId: coachUser.id },
      );
      expect(receipt).toEqual({
        conversationId,
        readerId: coachUser.id,
        readAt: expect.any(Date) as Date,
        count: 2,
      });
      expect(notificationsService.markSeenByData).toHaveBeenCalledWith(
        coachUser.id,
        NotificationType.MESSAGE_RECEIVED,
        'conversationId',
        conversationId,
      );
      expect(realtime.emitToUsers).toHaveBeenCalledWith(
        [athleteUser.id],
        CHAT_EVENTS.read,
        receipt,
      );
    });

    it('does not emit when nothing was unread', async () => {
      await service.markRead(conversationId, coachAuth);
      expect(realtime.emitToUsers).not.toHaveBeenCalled();
    });

    it('refuses a non participant', async () => {
      await expect(
        service.markRead(conversationId, strangerAuth),
      ).rejects.toThrow(ForbiddenException);
      expect(updateQuery.execute).not.toHaveBeenCalled();
    });
  });
});
