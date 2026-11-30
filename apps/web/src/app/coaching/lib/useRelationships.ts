"use client";

import { useCallback, useEffect, useState } from "react";
import { getSession, Session } from "@/app/programation/lib/api";
import { Relationship, relationshipsApi } from "./relationships";
import { useRelationshipEvents } from "./useRelationshipEvents";

export interface RelationshipsState {
  // undefined = still checking, null = not logged in
  session: Session | null | undefined;
  relationships: Relationship[];
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  // Replace one relationship locally after an action, without waiting for a refetch
  upsert: (relationship: Relationship) => void;
}

// Session + the user's relationships, kept up to date by the notifications stream
export function useRelationships(): RelationshipsState {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = session?.token ?? null;
  const canHaveRelationships = session?.role === "athlete" || session?.role === "coach";

  const reload = useCallback(async () => {
    if (!token) return;
    try {
      setRelationships(await relationshipsApi.list(token));
      setError("");
    } catch {
      setError("Impossible de charger vos demandes de coaching.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    getSession().then((current) => {
      setSession(current);
      if (!current || (current.role !== "athlete" && current.role !== "coach")) setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!canHaveRelationships || !token) return;
    let active = true;
    relationshipsApi
      .list(token)
      .then((list) => {
        if (!active) return;
        setRelationships(list);
        setError("");
      })
      .catch(() => {
        if (active) setError("Impossible de charger vos demandes de coaching.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canHaveRelationships, token]);

  useRelationshipEvents(canHaveRelationships ? token : null, reload);

  const upsert = useCallback((updated: Relationship) => {
    setRelationships((current) => {
      const exists = current.some((r) => r.id === updated.id);
      return exists ? current.map((r) => (r.id === updated.id ? updated : r)) : [updated, ...current];
    });
  }, []);

  return { session, relationships, loading, error, reload, upsert };
}
