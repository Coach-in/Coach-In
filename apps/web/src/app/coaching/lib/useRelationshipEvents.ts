"use client";

import { useEffect, useEffectEvent } from "react";
import { isRelationshipEvent, LiveNotification, relationshipsApi } from "./relationships";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const MAX_RETRY_DELAY_MS = 30000;

/**
 * Listens to the notifications SSE stream and calls `onChange` when a relationship
 * event arrives (request sent, accepted, refused).
 *
 * EventSource cannot send an Authorization header, so a 60s single-purpose ticket is
 * requested first. A ticket is only checked when the stream opens, which is why each
 * reconnection asks for a fresh one instead of letting EventSource retry the old URL.
 * Events missed while disconnected are not replayed by the API, so `onChange` is also
 * called after a reconnection to let the page refetch.
 */
export function useRelationshipEvents(token: string | null | undefined, onChange: () => void) {
  const notify = useEffectEvent(onChange);

  useEffect(() => {
    if (!token || typeof EventSource === "undefined") return;

    let cancelled = false;
    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;

    const scheduleReconnect = () => {
      if (cancelled) return;
      const delay = Math.min(MAX_RETRY_DELAY_MS, 1000 * 2 ** attempt);
      attempt += 1;
      retryTimer = setTimeout(connect, delay);
    };

    async function connect() {
      try {
        const { ticket } = await relationshipsApi.streamTicket(token!);
        if (cancelled) return;

        const reconnecting = attempt > 0;
        source = new EventSource(`${API_URL}/notifications/stream?ticket=${encodeURIComponent(ticket)}`);

        source.addEventListener("open", () => {
          if (reconnecting) notify();
          attempt = 0;
        });

        source.addEventListener("notification", (event) => {
          try {
            const notification = JSON.parse((event as MessageEvent<string>).data) as LiveNotification;
            if (isRelationshipEvent(notification)) notify();
          } catch {
            // Ignore malformed payloads
          }
        });

        source.addEventListener("error", () => {
          source?.close();
          source = null;
          scheduleReconnect();
        });
      } catch {
        scheduleReconnect();
      }
    }

    connect();

    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
      source?.close();
    };
  }, [token]);
}
