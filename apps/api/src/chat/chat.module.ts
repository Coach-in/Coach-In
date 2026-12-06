import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Relationship } from '../relationships/entities/relationship.entity';
import { ChatRealtime } from './chat-realtime.service';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';
import { Message } from './entities/message.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Message, Relationship]),
    NotificationsModule,
    AuthModule,
  ],
  controllers: [ChatController],
  providers: [ChatService, ChatRealtime, ChatGateway],
})
export class ChatModule {}
