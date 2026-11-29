import {
  Body,
  Controller,
  Get,
  Logger,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { ChatService } from './chat.service';
import { ListMessagesQueryDto } from './dto/list-messages-query.dto';
import { SendMessageDto } from './dto/send-message.dto';

const messageExample = {
  id: 'msg-uuid-1234',
  conversationId: 'rel-uuid-1234',
  senderId: 'user-uuid-1234',
  content: 'Salut, on décale la séance à jeudi ?',
  sentAt: '2026-11-29T12:00:00.000Z',
  readAt: null,
};

const conversationIdParam = {
  name: 'id',
  description: 'Conversation id (the id of the accepted relationship)',
};

@ApiTags('Chat')
@ApiBearerAuth('access-token')
@Controller('conversations')
export class ChatController {
  private readonly logger = new Logger(ChatController.name);

  constructor(private readonly chatService: ChatService) {}

  @Get()
  @ApiOperation({
    summary: 'List your conversations (requires JWT)',
    description:
      'One conversation per accepted relationship, most recent activity first, with the peer, the last message and the number of unread messages.',
  })
  @ApiResponse({
    status: 200,
    schema: {
      example: [
        {
          id: 'rel-uuid-1234',
          peer: { userId: 'user-uuid-5678', username: 'jane', role: 'coach' },
          lastMessage: messageExample,
          unreadCount: 2,
          createdAt: '2026-11-01T10:00:00.000Z',
        },
      ],
    },
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  findConversations(@CurrentUser() user: AuthUser) {
    this.logger.debug(`[GET /conversations] Received request`);
    return this.chatService.listConversations(user);
  }

  @Get(':id/messages')
  @ApiOperation({
    summary: 'Message history of a conversation (requires JWT)',
    description:
      'Newest first. The cursor of the next (older) page is sent in the `X-Next-Cursor` response header, absent on the last page.',
  })
  @ApiParam(conversationIdParam)
  @ApiResponse({ status: 200, schema: { example: [messageExample] } })
  @ApiResponse({ status: 400, description: 'Invalid id, limit or cursor' })
  @ApiResponse({
    status: 403,
    description: 'Not a participant, or relationship not accepted',
  })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  async findMessages(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ListMessagesQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.logger.debug(`[GET /conversations/${id}/messages] Received request`);
    const page = await this.chatService.listMessages(id, user, query);
    if (page.nextCursor) response.setHeader('X-Next-Cursor', page.nextCursor);
    return page.items;
  }

  @Post(':id/messages')
  @ApiOperation({
    summary: 'Send a message (requires JWT)',
    description:
      'Stores the message, pushes `message:new` to both users on the `/chat` socket and notifies the peer. Same effect as the `message:send` socket event.',
  })
  @ApiParam(conversationIdParam)
  @ApiResponse({ status: 201, schema: { example: messageExample } })
  @ApiResponse({ status: 400, description: 'Empty or too long content' })
  @ApiResponse({
    status: 403,
    description: 'Not a participant, or relationship not accepted',
  })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  send(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SendMessageDto,
  ) {
    this.logger.debug(`[POST /conversations/${id}/messages] Received request`);
    return this.chatService.send(id, user, dto.content);
  }

  @Patch(':id/read')
  @ApiOperation({
    summary: 'Mark the conversation as read (requires JWT)',
    description:
      "Marks the peer's messages as read, clears the matching notifications and sends `conversation:read` to the peer.",
  })
  @ApiParam(conversationIdParam)
  @ApiResponse({
    status: 200,
    schema: {
      example: {
        conversationId: 'rel-uuid-1234',
        readerId: 'user-uuid-1234',
        readAt: '2026-11-29T12:05:00.000Z',
        count: 2,
      },
    },
  })
  @ApiResponse({
    status: 403,
    description: 'Not a participant, or relationship not accepted',
  })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  markRead(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    this.logger.debug(`[PATCH /conversations/${id}/read] Received request`);
    return this.chatService.markRead(id, user);
  }
}
