import { BadRequestException } from '@nestjs/common';

/**
 * Opaque keyset cursor for lists ordered by (timestamp DESC, id DESC).
 * Encodes `<ISO timestamp>|<uuid>` as base64url.
 */
export interface Cursor {
  sentAt: Date;
  id: string;
}

const CURSOR_PATTERN =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)\|([0-9a-f-]{36})$/i;

export function encodeCursor(sentAt: Date, id: string): string {
  return Buffer.from(`${sentAt.toISOString()}|${id}`).toString('base64url');
}

export function decodeCursor(cursor: string): Cursor {
  const match = CURSOR_PATTERN.exec(
    Buffer.from(cursor, 'base64url').toString('utf8'),
  );
  if (!match) throw new BadRequestException('Invalid cursor');
  return { sentAt: new Date(match[1]), id: match[2] };
}
