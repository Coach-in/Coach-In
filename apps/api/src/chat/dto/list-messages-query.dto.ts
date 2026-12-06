import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MESSAGES_DEFAULT_LIMIT, MESSAGES_MAX_LIMIT } from '../chat.service';

export class ListMessagesQueryDto {
  @ApiPropertyOptional({
    minimum: 1,
    maximum: MESSAGES_MAX_LIMIT,
    example: MESSAGES_DEFAULT_LIMIT,
    description: `Page size, ${MESSAGES_DEFAULT_LIMIT} by default.`,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MESSAGES_MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({
    description:
      'Opaque cursor taken from the X-Next-Cursor header of the previous page.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  cursor?: string;
}
