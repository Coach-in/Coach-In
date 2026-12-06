import type { Namespace } from 'socket.io';
import { ChatRealtime } from './chat-realtime.service';

describe('ChatRealtime', () => {
  it('does nothing before the gateway is attached', () => {
    expect(() =>
      new ChatRealtime().emitToUsers(['u1'], 'event', {}),
    ).not.toThrow();
  });

  it("emits to the users' rooms", () => {
    const emit = jest.fn();
    const to = jest.fn(() => ({ emit }));
    const realtime = new ChatRealtime();
    realtime.attach({ to } as unknown as Namespace);

    realtime.emitToUsers(['u1', 'u2'], 'message:new', { id: 'm' });

    expect(to).toHaveBeenCalledWith(['user:u1', 'user:u2']);
    expect(emit).toHaveBeenCalledWith('message:new', { id: 'm' });
  });
});
