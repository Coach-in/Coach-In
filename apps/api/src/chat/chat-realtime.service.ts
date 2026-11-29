import { Injectable } from '@nestjs/common';
import type { Namespace } from 'socket.io';

export const CHAT_EVENTS = {
  send: 'message:send',
  newMessage: 'message:new',
  read: 'conversation:read',
  error: 'chat:error',
} as const;

export const userRoom = (userId: string): string => `user:${userId}`;

/**
 * Bridge between the chat service and the socket.io namespace, so REST and
 * websocket paths emit the same events without a circular dependency.
 */
@Injectable()
export class ChatRealtime {
  private server: Namespace | null = null;

  attach(server: Namespace): void {
    this.server = server;
  }

  emitToUsers(userIds: string[], event: string, payload: unknown): void {
    if (!this.server || userIds.length === 0) return;
    this.server.to(userIds.map(userRoom)).emit(event, payload);
  }
}
