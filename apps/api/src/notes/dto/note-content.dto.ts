import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export const NOTE_MAX_LENGTH = 5000;

/** Body of `POST` and `PATCH /athletes/:athleteId/notes`. */
export class NoteContentDto {
  @ApiProperty({
    example: 'Genou droit sensible sur les squats profonds, limiter la charge.',
    maxLength: NOTE_MAX_LENGTH,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(NOTE_MAX_LENGTH)
  content: string;
}
