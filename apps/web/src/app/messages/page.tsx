"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Avatar, ErrorBox, Gate, Spinner } from "@/app/coaching/_components/ui";
import { counterpart, groupByStatus } from "@/app/coaching/lib/relationships";
import { useRelationships } from "@/app/coaching/lib/useRelationships";

/*
 * Messaging layout. Conversations are the user's accepted relationships (real data).
 * Messages themselves need a backend messaging module that does not exist yet, so the
 * thread shows an empty state and the composer is disabled. Nothing is stored client-side.
 */
function MessagesView() {
  const { session, relationships, loading, error } = useRelationships();
  const searchParams = useSearchParams();
  const router = useRouter();

  if (session === undefined) return <Spinner />;
  if (!session) {
    return <Gate title="Connectez-vous" text="Connectez-vous pour accéder à vos messages." cta="Se connecter" href="/login" />;
  }
  if (session.role !== "athlete" && session.role !== "coach") {
    return <Gate title="Espace réservé" text="La messagerie est réservée aux sportifs et aux coachs." cta="Retour à l'accueil" href="/" />;
  }

  const role = session.role;
  const conversations = groupByStatus(relationships).accepted;
  const selectedId = searchParams.get("relationship");
  const selected = conversations.find((r) => r.id === selectedId) ?? null;
  const partner = selected ? counterpart(selected, role) : null;

  return (
    <div className="h-[calc(100vh-4rem)] bg-navy-800 px-4 py-6 text-ink md:px-[5vw]">
      <div className="mx-auto flex h-full max-w-5xl overflow-hidden rounded-2xl border border-gold-border bg-navy-900">
        {/* Conversation list: hidden on small screens once a conversation is open */}
        <aside
          className={`w-full shrink-0 flex-col border-r border-gold-border md:flex md:w-80 ${selected ? "hidden" : "flex"}`}
        >
          <div className="border-b border-gold-border bg-navy-wash px-5 py-4">
            <h1 className="font-display text-lg font-bold text-gold-cream">Messages</h1>
          </div>
          <div className="flex-1 overflow-y-auto">
            {error && (
              <div className="p-4">
                <ErrorBox message={error} />
              </div>
            )}
            {loading ? (
              <Spinner />
            ) : conversations.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <p className="text-sm text-ink-muted">
                  {role === "coach"
                    ? "Vos conversations apparaîtront ici dès que vous aurez accepté un sportif."
                    : "Vos conversations apparaîtront ici dès qu'un coach aura accepté votre demande."}
                </p>
                <Link
                  href={role === "coach" ? "/coaching" : "/catalog"}
                  className="mt-4 inline-block text-xs font-semibold text-gold transition-colors hover:text-gold-light"
                >
                  {role === "coach" ? "Voir les demandes →" : "Trouver un coach →"}
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-gold-border">
                {conversations.map((relationship) => {
                  const other = counterpart(relationship, role);
                  const active = relationship.id === selected?.id;
                  return (
                    <li key={relationship.id}>
                      <button
                        type="button"
                        onClick={() => router.replace(`/messages?relationship=${relationship.id}`)}
                        className={`flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-navy-wash ${
                          active ? "bg-gold-muted" : ""
                        }`}
                      >
                        <Avatar username={other.user?.username} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{other.user?.username}</p>
                          <p className="truncate text-xs text-ink-subtle">
                            {role === "coach" ? "Athlète" : relationship.coach.specialty || "Coach"}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Thread */}
        <section className={`min-w-0 flex-1 flex-col md:flex ${selected ? "flex" : "hidden"}`}>
          {selected && partner ? (
            <>
              <div className="flex items-center gap-3 border-b border-gold-border bg-navy-wash px-5 py-3">
                <button
                  type="button"
                  onClick={() => router.replace("/messages")}
                  className="text-gold md:hidden"
                  aria-label="Retour aux conversations"
                >
                  ←
                </button>
                <Avatar username={partner.user?.username} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{partner.user?.username}</p>
                  <Link
                    href={`/relationships/${selected.id}`}
                    className="text-xs text-ink-subtle transition-colors hover:text-gold"
                  >
                    Voir la relation
                  </Link>
                </div>
              </div>

              <div className="flex flex-1 items-center justify-center overflow-y-auto px-6">
                <div className="max-w-sm text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-gold-border bg-gold-muted text-gold-light">
                    <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z"
                      />
                    </svg>
                  </div>
                  <p className="font-display mb-2 font-bold text-ink">La messagerie arrive bientôt</p>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    Vous pourrez bientôt échanger directement avec {partner.user?.username} ici.
                  </p>
                </div>
              </div>

              <form className="flex items-center gap-3 border-t border-gold-border px-4 py-3" onSubmit={(e) => e.preventDefault()}>
                <label htmlFor="message" className="sr-only">
                  Message
                </label>
                <input
                  id="message"
                  type="text"
                  disabled
                  placeholder="Messagerie bientôt disponible"
                  className="flex-1 rounded-xl border border-gold-border bg-navy-950 px-4 py-2.5 text-sm text-ink placeholder-ink-muted disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled
                  className="rounded-xl bg-gradient-to-br from-gold to-gold-light px-4 py-2.5 text-sm font-bold text-on-accent disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Envoyer
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center px-6">
              <p className="text-sm text-ink-muted">Sélectionnez une conversation.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  // useSearchParams (selected conversation in the URL) needs a Suspense boundary
  return (
    <Suspense fallback={<Spinner />}>
      <MessagesView />
    </Suspense>
  );
}
