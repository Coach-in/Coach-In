"use client";

import Link from "next/link";
import { useState } from "react";
import { Relationship, relationshipsApi, sendErrorMessage } from "@/app/coaching/lib/relationships";

interface RequestCoachButtonProps {
  coachId: string;
  // undefined = session still loading
  viewerRole: "guest" | "athlete" | "coach" | "admin" | undefined;
  token: string | null;
  existing: Relationship | undefined;
  onSent: (relationship: Relationship) => void;
}

const badge = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold";

export function RequestCoachButton({ coachId, viewerRole, token, existing, onSent }: Readonly<RequestCoachButtonProps>) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // Coaches and admins cannot request coaching; nothing to show while the session loads
  if (viewerRole === undefined || viewerRole === "coach" || viewerRole === "admin") return null;

  if (viewerRole === "guest" || !token) {
    return (
      <Link href="/login" className="text-[0.75rem] font-semibold text-gold transition-colors hover:text-gold-light">
        Se connecter pour demander un coaching
      </Link>
    );
  }

  if (existing?.status === "accepted") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className={`${badge} border-success-line bg-success-surface text-success-ink`}>Votre coach</span>
        <Link
          href={`/messages?relationship=${existing.id}`}
          className="text-[0.75rem] font-semibold text-gold transition-colors hover:text-gold-light"
        >
          Messages →
        </Link>
      </div>
    );
  }

  if (existing?.status === "pending") {
    return (
      <Link href={`/relationships/${existing.id}`} className={`${badge} border-warning-line bg-warning-surface text-warning-ink`}>
        Demande envoyée
      </Link>
    );
  }

  const send = async () => {
    setSending(true);
    setError("");
    try {
      const athlete = await relationshipsApi.myAthleteProfile(token);
      onSent(await relationshipsApi.send(token, athlete.id, coachId));
    } catch (err) {
      setError(sendErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      {existing?.status === "refused" && (
        <span className="text-[0.7rem] text-ink-subtle">Votre précédente demande a été refusée.</span>
      )}
      <button
        type="button"
        onClick={send}
        disabled={sending}
        className="self-start rounded-lg bg-gradient-to-br from-gold to-gold-light px-3.5 py-1.5 text-[0.75rem] font-bold text-on-accent transition-all hover:-translate-y-0.5 hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
      >
        {sending ? "Envoi…" : existing?.status === "refused" ? "Renvoyer une demande" : "Demander un coaching"}
      </button>
      {error && (
        <p role="alert" className="text-[0.7rem] text-danger-ink">
          {error}
        </p>
      )}
    </div>
  );
}
