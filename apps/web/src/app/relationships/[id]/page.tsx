"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AnswerButtons } from "@/app/coaching/_components/AnswerButtons";
import { Avatar, ErrorBox, Gate, primaryButton, Spinner, StatusBadge } from "@/app/coaching/_components/ui";
import { formatDate } from "@/app/coaching/lib/relationships";
import { useRelationships } from "@/app/coaching/lib/useRelationships";

const STATUS_TEXT = {
  athlete: {
    pending: "Votre demande a bien été envoyée. Le coach sera notifié et pourra l'accepter ou la refuser.",
    accepted: "Le coach a accepté votre demande. Vous pouvez désormais échanger avec lui.",
    refused: "Le coach a décliné votre demande. Vous pouvez chercher un autre coach dans le catalogue.",
  },
  coach: {
    pending: "Ce sportif souhaite être coaché par vous. Acceptez ou refusez sa demande.",
    accepted: "Vous accompagnez ce sportif. Vous pouvez échanger avec lui depuis la messagerie.",
    refused: "Vous avez décliné cette demande.",
  },
} as const;

export default function RelationshipPage() {
  const { id } = useParams<{ id: string }>();
  const { session, relationships, loading, error, upsert } = useRelationships();

  if (session === undefined || (session && loading)) return <Spinner />;
  if (!session) {
    return <Gate title="Connectez-vous" text="Connectez-vous pour voir cette demande." cta="Se connecter" href="/login" />;
  }
  if (session.role !== "athlete" && session.role !== "coach") {
    return <Gate title="Espace réservé" text="Cet espace est réservé aux sportifs et aux coachs." cta="Retour à l'accueil" href="/" />;
  }

  const role = session.role;
  // The API only lists relationships the user is part of, so "not found" also covers someone else's request
  const relationship = relationships.find((r) => r.id === id);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-navy-800 px-[5vw] py-16 text-ink">
      <div className="mx-auto max-w-2xl">
        <Link href="/coaching" className="mb-8 inline-block text-xs font-semibold text-gold transition-colors hover:text-gold-light">
          ← Mon coaching
        </Link>

        {error && <ErrorBox message={error} />}

        {!error && !relationship && (
          <div className="rounded-2xl border border-dashed border-gold-border bg-gold-faint py-16 text-center">
            <p className="text-sm text-ink-muted">Cette demande est introuvable.</p>
          </div>
        )}

        {relationship && (
          <article className="overflow-hidden rounded-2xl border border-gold-border bg-navy-900 shadow-glow animate-item-in">
            <div className="flex items-center justify-between gap-4 border-b border-gold-border bg-navy-wash px-6 py-4">
              <h1 className="font-display text-lg font-bold text-ink">Demande de coaching</h1>
              <StatusBadge status={relationship.status} />
            </div>

            <div className="grid grid-cols-1 gap-6 px-6 py-6 sm:grid-cols-2">
              <section className="flex items-start gap-3">
                <Avatar username={relationship.athlete.user?.username} />
                <div className="min-w-0">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[2px] text-ink-subtle">Sportif</p>
                  <p className="font-display truncate font-bold text-ink">{relationship.athlete.user?.username}</p>
                  {relationship.athlete.age != null && (
                    <p className="text-xs text-ink-muted">{relationship.athlete.age} ans</p>
                  )}
                  {relationship.athlete.goals && (
                    <p className="mt-1 text-xs text-ink-body">{relationship.athlete.goals}</p>
                  )}
                </div>
              </section>
              <section className="flex items-start gap-3">
                <Avatar username={relationship.coach.user?.username} />
                <div className="min-w-0">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[2px] text-ink-subtle">Coach</p>
                  <p className="font-display truncate font-bold text-ink">{relationship.coach.user?.username}</p>
                  {relationship.coach.specialty && (
                    <p className="text-xs font-medium text-gold">{relationship.coach.specialty}</p>
                  )}
                </div>
              </section>
            </div>

            <div className="space-y-4 border-t border-gold-border px-6 py-5">
              <p className="text-sm leading-relaxed text-ink-body">{STATUS_TEXT[role][relationship.status]}</p>
              <p className="text-xs text-ink-subtle">Envoyée le {formatDate(relationship.createdAt)}</p>

              {role === "coach" && relationship.status === "pending" && (
                <AnswerButtons token={session.token} relationshipId={relationship.id} onAnswered={upsert} />
              )}
              {relationship.status === "accepted" && (
                <Link href={`/messages?relationship=${relationship.id}`} className={`inline-block ${primaryButton}`}>
                  Ouvrir la conversation
                </Link>
              )}
              {role === "athlete" && relationship.status === "refused" && (
                <Link href="/catalog" className={`inline-block ${primaryButton}`}>
                  Voir les coachs
                </Link>
              )}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
