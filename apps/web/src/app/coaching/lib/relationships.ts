// Client and helpers for the coaching relationships (athlete <-> coach requests)
import { ApiError, request } from "@/app/programation/lib/api";

export type RelationshipStatus = "pending" | "accepted" | "refused";

export interface PartyTag {
  id: string;
  name: string;
}

interface PartyUser {
  id: string;
  username: string;
}

export interface AthleteParty {
  id: string;
  age?: number | null;
  goals?: string | null;
  user: PartyUser;
  tags?: PartyTag[];
}

export interface CoachParty {
  id: string;
  specialty?: string | null;
  bio?: string | null;
  user: PartyUser;
  tags?: PartyTag[];
}

export interface Relationship {
  id: string;
  status: RelationshipStatus;
  createdAt: string;
  athlete: AthleteParty;
  coach: CoachParty;
}

// Shape of a notification pushed on the SSE stream (only the fields used here)
export interface LiveNotification {
  id: string;
  type: string;
  data?: Record<string, unknown> | null;
}

export const relationshipsApi = {
  list: (token: string) => request<Relationship[]>(token, "/relationships"),

  // The API checks that athleteId belongs to the token owner, so it must come from /athletes/me
  send: (token: string, athleteId: string, coachId: string) =>
    request<Relationship>(token, "/relationships", {
      method: "POST",
      body: JSON.stringify({ athleteId, coachId }),
    }),

  accept: (token: string, id: string) =>
    request<Relationship>(token, `/relationships/${encodeURIComponent(id)}/accept`, { method: "POST" }),

  refuse: (token: string, id: string) =>
    request<Relationship>(token, `/relationships/${encodeURIComponent(id)}/refuse`, { method: "POST" }),

  myAthleteProfile: (token: string) => request<{ id: string }>(token, "/athletes/me"),

  streamTicket: (token: string) =>
    request<{ ticket: string; expiresIn: number }>(token, "/notifications/stream-ticket", { method: "POST" }),
};

export const STATUS_LABEL: Record<RelationshipStatus, string> = {
  pending: "En attente",
  accepted: "Acceptée",
  refused: "Refusée",
};

export function isRelationshipEvent(notification: LiveNotification): boolean {
  return typeof notification.type === "string" && notification.type.startsWith("relationship.");
}

export function sendErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 409) return "Une demande est déjà en cours ou acceptée avec ce coach.";
    if (err.status === 400) return "Ce coach n'est pas encore vérifié.";
    if (err.status === 404) return "Ce coach ou votre profil sportif est introuvable.";
    if (err.status === 403) return "Vous ne pouvez envoyer une demande que pour votre propre profil.";
    if (err.status === 401) return "Votre session a expiré, reconnectez-vous.";
  }
  return "Impossible d'envoyer la demande. Réessayez.";
}

export function answerErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 409) return "Cette demande a déjà reçu une réponse.";
    if (err.status === 403) return "Seul le coach concerné peut répondre à cette demande.";
    if (err.status === 404) return "Cette demande n'existe plus.";
    if (err.status === 401) return "Votre session a expiré, reconnectez-vous.";
  }
  return "Impossible d'enregistrer la réponse. Réessayez.";
}

export function sortNewestFirst(relationships: Relationship[]): Relationship[] {
  return [...relationships].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function groupByStatus(relationships: Relationship[]): Record<RelationshipStatus, Relationship[]> {
  const groups: Record<RelationshipStatus, Relationship[]> = { pending: [], accepted: [], refused: [] };
  for (const relationship of sortNewestFirst(relationships)) {
    groups[relationship.status]?.push(relationship);
  }
  return groups;
}

// Most relevant relationship per coach: an active one (accepted, then pending) wins over older refusals
export function relationshipByCoach(relationships: Relationship[]): Map<string, Relationship> {
  const rank: Record<RelationshipStatus, number> = { accepted: 0, pending: 1, refused: 2 };
  const byCoach = new Map<string, Relationship>();
  for (const relationship of sortNewestFirst(relationships)) {
    const current = byCoach.get(relationship.coach.id);
    if (!current || rank[relationship.status] < rank[current.status]) {
      byCoach.set(relationship.coach.id, relationship);
    }
  }
  return byCoach;
}

// The other person in the relationship, from the viewer's point of view
export function counterpart(relationship: Relationship, viewerRole: "athlete" | "coach") {
  return viewerRole === "coach" ? relationship.athlete : relationship.coach;
}

export function initials(username: string | undefined | null): string {
  if (!username) return "?";
  return (
    username
      .split(/[\s_.-]+/)
      .filter(Boolean)
      .map((part) => part[0].toUpperCase())
      .join("")
      .slice(0, 2) || "?"
  );
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}
