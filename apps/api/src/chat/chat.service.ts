import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThan, Not, Repository } from 'typeorm';
import type { AuthUser } from '../auth/auth.types';
import { NotificationType } from '../notifications/entities/notification.entity';
import { NotificationsService } from '../notifications/notifications.service';
import {
  Relationship,
  RelationshipStatus,
} from '../relationships/entities/relationship.entity';
import { User } from '../users/entities/user.entity';
import { decodeCursor, encodeCursor } from '../utils/cursor';
import { CHAT_EVENTS, ChatRealtime } from './chat-realtime.service';
import { Message } from './entities/message.entity';

export const MESSAGE_MAX_LENGTH = 2000;
export const MESSAGES_DEFAULT_LIMIT = 30;
export const MESSAGES_MAX_LIMIT = 100;

export interface ChatPeerView {
  userId: string;
  username: string;
  role: string;
}

export interface MessageView {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  sentAt: Date;
  readAt: Date | null;
}

export interface ConversationView {
  /** The id of the accepted relationship. */
  id: string;
  peer: ChatPeerView;
  lastMessage: MessageView | null;
  unreadCount: number;
  createdAt: Date;
}

export interface MessagePage {
  items: MessageView[];
  nextCursor: string | null;
}

export interface ReadReceipt {
  conversationId: string;
  readerId: string;
  readAt: Date;
  count: number;
}

interface Participants {
  relationship: Relationship;
  me: User;
  peer: User;
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,
    @InjectRepository(Relationship)
    private readonly relationshipRepository: Repository<Relationship>,
    private readonly notificationsService: NotificationsService,
    private readonly realtime: ChatRealtime,
  ) {}

  /**
   * Loads a conversation and checks the requester may use it: the
   * relationship must be accepted and the requester one of its two users.
   */
  async assertParticipant(
    conversationId: string,
    requester: AuthUser,
  ): Promise<Participants> {
    const relationship = await this.relationshipRepository.findOne({
      where: { id: conversationId },
    });
    if (!relationship) {
      throw new NotFoundException(`Conversation #${conversationId} not found`);
    }

    const athleteUser = relationship.athlete?.user;
    const coachUser = relationship.coach?.user;
    const me =
      athleteUser?.id === requester.id
        ? athleteUser
        : coachUser?.id === requester.id
          ? coachUser
          : null;
    const peer = me === athleteUser ? coachUser : athleteUser;
    if (!me || !peer) {
      throw new ForbiddenException(
        'You can only chat inside your own relationships',
      );
    }
    if (relationship.status !== RelationshipStatus.ACCEPTED) {
      throw new ForbiddenException(
        'Chat is only available once the relationship is accepted',
      );
    }
    return { relationship, me, peer };
  }

  async listConversations(requester: AuthUser): Promise<ConversationView[]> {
    this.logger.debug(`[listConversations] userId=${requester.id}`);
    const relationships = await this.relationshipRepository.find({
      where: [
        {
          status: RelationshipStatus.ACCEPTED,
          athlete: { user: { id: requester.id } },
        },
        {
          status: RelationshipStatus.ACCEPTED,
          coach: { user: { id: requester.id } },
        },
      ],
    });

    const conversations = await Promise.all(
      relationships.map(async (relationship) => {
        const peer =
          relationship.athlete.user.id === requester.id
            ? relationship.coach.user
            : relationship.athlete.user;
        const [last, unreadCount] = await Promise.all([
          this.messageRepository.findOne({
            where: { relationship: { id: relationship.id } },
            relations: { sender: true },
            order: { sentAt: 'DESC', id: 'DESC' },
          }),
          this.messageRepository.count({
            where: {
              relationship: { id: relationship.id },
              sender: { id: Not(requester.id) },
              readAt: IsNull(),
            },
          }),
        ]);
        return {
          id: relationship.id,
          peer: toPeerView(peer),
          lastMessage: last ? toMessageView(last, relationship.id) : null,
          unreadCount,
          createdAt: relationship.createdAt,
        };
      }),
    );

    return conversations.sort(
      (a, b) => activity(b).getTime() - activity(a).getTime(),
    );
  }

  /** Messages of a conversation, newest first, keyset-paginated. */
  async listMessages(
    conversationId: string,
    requester: AuthUser,
    options: { limit?: number; cursor?: string } = {},
  ): Promise<MessagePage> {
    await this.assertParticipant(conversationId, requester);
    const limit = Math.min(
      options.limit ?? MESSAGES_DEFAULT_LIMIT,
      MESSAGES_MAX_LIMIT,
    );
    const relationship = { id: conversationId };
    const where = options.cursor
      ? (() => {
          const { sentAt, id } = decodeCursor(options.cursor);
          return [
            { relationship, sentAt: LessThan(sentAt) },
            { relationship, sentAt, id: LessThan(id) },
          ];
        })()
      : { relationship };

    const rows = await this.messageRepository.find({
      where,
      relations: { sender: true },
      order: { sentAt: 'DESC', id: 'DESC' },
      take: limit + 1,
    });
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const last = items[items.length - 1];
    return {
      items: items.map((message) => toMessageView(message, conversationId)),
      nextCursor: hasMore && last ? encodeCursor(last.sentAt, last.id) : null,
    };
  }

  /** Stores a message, notifies the peer and pushes it to both users' sockets. */
  async send(
    conversationId: string,
    requester: AuthUser,
    rawContent: string,
  ): Promise<MessageView> {
    const content = typeof rawContent === 'string' ? rawContent.trim() : '';
    if (!content) throw new BadRequestException('Message content is empty');
    if (content.length > MESSAGE_MAX_LENGTH) {
      throw new BadRequestException(
        `Message content must be at most ${MESSAGE_MAX_LENGTH} characters`,
      );
    }

    const { relationship, me, peer } = await this.assertParticipant(
      conversationId,
      requester,
    );
    const saved = await this.messageRepository.save(
      this.messageRepository.create({ relationship, sender: me, content }),
    );
    const view = toMessageView(saved, conversationId);
    this.logger.log(
      `[send] Message id=${saved.id} in conversation id=${conversationId}`,
    );

    this.realtime.emitToUsers([me.id, peer.id], CHAT_EVENTS.newMessage, view);
    await this.notifyPeer(conversationId, me, peer, saved.id);
    return view;
  }

  /** Marks the peer's messages as read and tells the peer. */
  async markRead(
    conversationId: string,
    requester: AuthUser,
  ): Promise<ReadReceipt> {
    const { me, peer } = await this.assertParticipant(
      conversationId,
      requester,
    );
    const readAt = new Date();
    const result = await this.messageRepository
      .createQueryBuilder()
      .update(Message)
      .set({ readAt })
      .where('relationship_id = :conversationId', { conversationId })
      .andWhere('sender_id != :readerId', { readerId: me.id })
      .andWhere('"readAt" IS NULL')
      .execute();
    const receipt: ReadReceipt = {
      conversationId,
      readerId: me.id,
      readAt,
      count: result.affected ?? 0,
    };

    await this.notificationsService.markSeenByData(
      me.id,
      NotificationType.MESSAGE_RECEIVED,
      'conversationId',
      conversationId,
    );
    if (receipt.count > 0) {
      this.realtime.emitToUsers([peer.id], CHAT_EVENTS.read, receipt);
    }
    return receipt;
  }

  /**
   * One unread notification per conversation: a new one is only created when
   * the peer has read (or has no) previous message notification for it.
   */
  private async notifyPeer(
    conversationId: string,
    sender: User,
    receiver: User,
    messageId: string,
  ): Promise<void> {
    try {
      const pending = await this.notificationsService.hasUnread(
        receiver.id,
        NotificationType.MESSAGE_RECEIVED,
        'conversationId',
        conversationId,
      );
      if (pending) return;
      const notification = await this.notificationsService.create({
        type: NotificationType.MESSAGE_RECEIVED,
        message: `${sender.username} vous a envoyé un message.`,
        sender,
        receiver,
        data: { conversationId, messageId, senderName: sender.username },
        link: `/conversations/${conversationId}`,
      });
      this.notificationsService.publish(notification);
    } catch (error) {
      // The message is stored and delivered: a failed notification must not fail the send.
      this.logger.error(
        `[notifyPeer] Could not notify user id=${receiver.id}: ${(error as Error).message}`,
      );
    }
  }
}

function toPeerView(user: User): ChatPeerView {
  return { userId: user.id, username: user.username, role: user.role };
}

function toMessageView(message: Message, conversationId: string): MessageView {
  return {
    id: message.id,
    conversationId,
    senderId: message.sender.id,
    content: message.content,
    sentAt: message.sentAt,
    readAt: message.readAt ?? null,
  };
}

function activity(conversation: ConversationView): Date {
  return conversation.lastMessage?.sentAt ?? conversation.createdAt;
}
