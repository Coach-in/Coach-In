"use client";

import Link from "next/link";
import { useState } from "react";
import { RelationshipCard } from "./_components/RelationshipCard";
import { ErrorBox, Gate, Spinner } from "./_components/ui";
import { groupByStatus, RelationshipStatus } from "./lib/relationships";
import { useRelationships } from "./lib/useRelationships";

type Role = "athlete" | "coach";

const TABS: Record<Role, { status: RelationshipStatus; label: string; empty: string }[]> = {
  coach: [
    { status: "pending", label: "Demandes reçues", empty: "Aucune demande en attente pour le moment." },
    { status: "accepted", label: "Mes athlètes", empty: "Vous n'accompagnez encore aucun athlète." },
    { status: "refused", label: "Historique", empty: "Aucune demande refusée." },
  ],
  athlete: [
    { status: "accepted", label: "Mes coachs", empty: "Vous n'avez pas encore de coach." },
    { status: "pending", label: "En attente", empty: "Aucune demande en attente." },
    { status: "refused", label: "Historique", empty: "Aucune demande refusée." },
  ],
};

export default function CoachingPage() {
  const { session, relationships, loading, error, upsert } = useRelationships();
  const [activeTab, setActiveTab] = useState<RelationshipStatus | null>(null);

  if (session === undefined) return <Spinner />;
  if (!session) {
    return (
      <Gate
        title="Connectez-vous"
        text="Retrouvez vos demandes de coaching et vos échanges avec votre coach ou vos athlètes."
        cta="Se connecter"
        href="/login"
      />
    );
  }
  if (session.role !== "athlete" && session.role !== "coach") {
    return (
      <Gate
        title="Espace réservé"
        text="Cet espace est réservé aux sportifs et aux coachs."
        cta="Retour à l'accueil"
        href="/"
      />
    );
  }

  const role: Role = session.role;
  const tabs = TABS[role];
  const groups = groupByStatus(relationships);
  const current = tabs.find((tab) => tab.status === activeTab) ?? tabs[0];
  const items = groups[current.status];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-navy-800 px-[5vw] py-16 text-ink">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10">
          <div className="mb-3 flex items-center gap-2.5 text-[0.7rem] font-semibold uppercase tracking-[3px] text-gold">
            <span className="h-px w-6 bg-gold" />
            {role === "coach" ? "Espace coach" : "Espace sportif"}
          </div>
          <h1 className="font-display mb-3 text-4xl font-black text-ink md:text-5xl">Mon coaching</h1>
          <p className="max-w-md text-sm leading-relaxed text-ink-muted">
            {role === "coach"
              ? "Répondez aux demandes des sportifs et retrouvez les athlètes que vous accompagnez."
              : "Suivez vos demandes de coaching et retrouvez les coachs qui vous accompagnent."}
          </p>
        </header>

        <div role="tablist" className="mb-8 flex flex-wrap gap-2 border-b border-gold-border">
          {tabs.map((tab) => {
            const selected = tab.status === current.status;
            const count = groups[tab.status].length;
            return (
              <button
                key={tab.status}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.status)}
                className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                  selected ? "border-gold text-gold-light" : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 text-[0.65rem] font-bold ${
                      tab.status === "pending" && role === "coach"
                        ? "bg-gold-warm text-graphite-800"
                        : "bg-gold-muted text-gold"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mb-6">
            <ErrorBox message={error} />
          </div>
        )}

        {loading ? (
          <Spinner label="Chargement de vos demandes…" />
        ) : items.length > 0 ? (
          <div role="tabpanel" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((relationship) => (
              <RelationshipCard
                key={relationship.id}
                relationship={relationship}
                viewerRole={role}
                token={session.token}
                onAnswered={upsert}
              />
            ))}
          </div>
        ) : (
          <div role="tabpanel" className="rounded-2xl border border-dashed border-gold-border bg-gold-faint py-16 text-center">
            <p className="text-sm text-ink-muted">{current.empty}</p>
            {role === "athlete" && current.status !== "refused" && (
              <Link
                href="/catalog"
                className="mt-4 inline-block text-xs font-semibold text-gold transition-colors hover:text-gold-light"
              >
                Trouver un coach →
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
