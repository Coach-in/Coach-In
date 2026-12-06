import { IsUUID } from 'class-validator';
import { SendMessageDto } from './send-message.dto';

/** Payload of the `message:send` socket event. */
export class SocketSendMessageDto extends SendMessageDto {
  @IsUUID()
  conversationId: string;
}

/** Payload of the `conversation:read` socket event. */
export class SocketReadDto {
  @IsUUID()
  conversationId: string;
}
