"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, ErrorBox } from "@/app/coaching/_components/ui";
import { counterpart, Relationship, relationshipsApi, sortNewestFirst } from "@/app/coaching/lib/relationships";
import { cardClass, ghostBtn, primaryBtn } from "./ui";

interface CoachingLinksProps {
  token: string;
  role: "athlete" | "coach";
}

// Accepted relationships with a shortcut to each conversation (real data, no mock messages)
export default function CoachingLinks({ token, role }: Readonly<CoachingLinksProps>) {
  const [relationships, setRelationships] = useState<Relationship[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    relationshipsApi
      .list(token)
      .then((list) => active && setRelationships(Array.isArray(list) ? sortNewestFirst(list) : []))
      .catch(() => active && setError("Impossible de charger vos échanges."));
    return () => {
      active = false;
    };
  }, [token]);

  if (error) return <ErrorBox message={error} />;
  if (!relationships) return <p className="text-ink-muted text-sm">Chargement…</p>;

  const accepted = relationships.filter((r) => r.status === "accepted");
  const pending = relationships.filter((r) => r.status === "pending");
  const noun = role === "athlete" ? "coach" : "athlète";

  return (
    <div className="flex flex-col gap-4 stagger-children">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-muted text-sm">
          {accepted.length === 0
            ? `Aucun ${noun} pour le moment`
            : `${accepted.length} ${noun}${accepted.length > 1 ? "s" : ""} · discutez avec eux en toute sécurité`}
        </p>
        <Link href="/coaching" className={ghostBtn}>
          {pending.length > 0 ? `${pending.length} demande${pending.length > 1 ? "s" : ""} en attente →` : "Mon coaching →"}
        </Link>
      </div>

      {accepted.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-gold-border bg-navy-900 px-6 py-12 text-center">
          <p className="text-ink-muted text-sm">
            {role === "athlete"
              ? "Envoyez une demande à un coach pour démarrer une conversation."
              : "Les sportifs dont vous acceptez la demande apparaîtront ici."}
          </p>
          {role === "athlete" && (
            <Link href="/catalog" className={primaryBtn}>
              Trouver un coach
            </Link>
          )}
        </div>
      ) : (
        accepted.map((relationship) => {
          const partner = counterpart(relationship, role);
          const detail = role === "athlete" ? relationship.coach.specialty : relationship.athlete.goals;
          return (
            <div key={relationship.id} className={`${cardClass} !flex-row flex-wrap items-center justify-between !gap-4`}>
              <div className="flex min-w-0 items-center gap-3">
                <Avatar username={partner.user.username} />
                <div className="min-w-0">
                  <div className="font-display truncate text-sm font-bold text-ink">@{partner.user.username}</div>
                  {detail && <div className="truncate text-xs text-ink-muted">{detail}</div>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/relationships/${relationship.id}`} className={ghostBtn}>
                  Détails
                </Link>
                <Link href={`/messages?relationship=${relationship.id}`} className={primaryBtn.replace("px-5 py-2.5", "px-4 py-2")}>
                  Message
                </Link>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
