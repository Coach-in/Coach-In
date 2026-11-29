import { BadRequestException } from '@nestjs/common';
import { decodeCursor, encodeCursor } from './cursor';

describe('cursor', () => {
  it('round-trips a timestamp and an id', () => {
    const sentAt = new Date('2026-11-29T10:00:00.123Z');
    const id = '11111111-1111-1111-1111-111111111111';
    expect(decodeCursor(encodeCursor(sentAt, id))).toEqual({ sentAt, id });
  });

  it('rejects a malformed cursor', () => {
    expect(() => decodeCursor('not-a-cursor')).toThrow(BadRequestException);
  });
});
