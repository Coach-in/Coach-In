"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSession, request, Session } from "@/app/programation/lib/api";
import { ErrorBox, Gate } from "@/app/coaching/_components/ui";
import { Relationship, relationshipsApi } from "@/app/coaching/lib/relationships";
import AccountForm from "@/app/components/profile/AccountForm";
import CoachDetailsForm from "@/app/components/profile/CoachDetailsForm";
import CoachingLinks from "@/app/components/profile/CoachingLinks";
import LogoutButton from "@/app/components/profile/LogoutButton";
import ProfileHero from "@/app/components/profile/ProfileHero";
import ProfileSkeleton from "@/app/components/profile/ProfileSkeleton";
import ProfileTabs from "@/app/components/profile/ProfileTabs";
import { ProfileTag } from "@/app/components/profile/profileApi";
import { cardClass, cardTitleClass, primaryBtn } from "@/app/components/profile/ui";

interface CoachProfile {
  id: string;
  specialty: string;
  bio?: string | null;
  isApproved: boolean;
  tags: ProfileTag[];
  user: { id: string; username: string; email: string };
}

type Tab = "overview" | "athletes" | "edit";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const initialsOf = (username: string) =>
  username
    .split(/[\s_.-]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase())
    .join("")
    .slice(0, 2) || "?";

export default function ProfilCoachPage() {
  // undefined = still checking, null = not logged in
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [coach, setCoach] = useState<CoachProfile | null>(null);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [tab, setTab] = useState<Tab>("overview");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    getSession().then(setSession);
  }, []);

  const token = session?.token ?? null;
  const isCoach = session?.role === "coach";

  useEffect(() => {
    if (!isCoach || !token) return;
    let active = true;
    request<CoachProfile>(token, "/coachs/me")
      .then((profile) => {
        if (!active) return;
        setCoach(profile);
        // An unapproved coach has no relationships yet, so don't ask
        if (profile.isApproved) {
          relationshipsApi
            .list(token)
            .then((list) => active && setRelationships(Array.isArray(list) ? list : []))
            .catch(() => {});
        }
      })
      .catch(() => active && setError("Impossible de charger votre profil coach."));
    return () => {
      active = false;
    };
  }, [isCoach, token]);

  const reloadCoach = async () => {
    if (!token) return;
    try {
      setCoach(await request<CoachProfile>(token, "/coachs/me"));
    } catch {}
  };

  const upload = async () => {
    if (!file || !coach || !token) return;
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${API_URL}/coach-documents/upload/${coach.id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError((data as { message?: string }).message || "Erreur lors de l'envoi du document.");
        return;
      }
      setSent(true);
      setFile(null);
    } catch {
      setError("Impossible d'envoyer le document.");
    } finally {
      setUploading(false);
    }
  };

  if (session === undefined) return <ProfileSkeleton />;
  if (!session) {
    return <Gate title="Connectez-vous" text="Accédez à votre profil coach." cta="Se connecter" href="/login" />;
  }
  if (!isCoach) {
    return <Gate title="Espace réservé" text="Cette page est réservée aux coachs." cta="Retour à l'accueil" href="/" />;
  }
  if (!coach) return error ? <ErrorBox message={error} /> : <ProfileSkeleton />;

  const accepted = relationships.filter((r) => r.status === "accepted").length;
  const pending = relationships.filter((r) => r.status === "pending").length;

  const tabs: { key: Tab; label: string }[] = [
    { key: "overview", label: "Vue d'ensemble" },
    ...(coach.isApproved ? [{ key: "athletes" as const, label: "Mes athlètes" }] : []),
    { key: "edit", label: "Modifier" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-600 to-navy-500 text-ink px-[5vw] py-25">
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        <ProfileHero
          initials={initialsOf(coach.user.username)}
          username={coach.user.username}
          email={coach.user.email}
          action={<LogoutButton />}
          badges={
            <>
              <span className="text-[0.7rem] font-semibold text-gold border border-gold-soft px-2 py-0.5 rounded-md bg-gold-muted">
                Coach
              </span>
              {coach.isApproved ? (
                <span className="text-[0.7rem] font-semibold text-success-ink border border-success-line px-2 py-0.5 rounded-md bg-success-surface">
                  Diplôme validé
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold text-warning-ink border border-warning-line px-2 py-0.5 rounded-md bg-warning-surface">
                  <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                  En attente de validation
                </span>
              )}
            </>
          }
          stats={[
            { n: accepted, l: "Athlètes" },
            { n: pending, l: "Demandes" },
            { n: coach.tags.length, l: "Tags" },
          ]}
          tags={coach.tags}
        />

        {!coach.isApproved && (
          <div role="status" className="animate-fade-up rounded-xl border border-warning-line bg-warning-surface p-4 text-sm text-warning-ink">
            <p className="font-semibold">Votre compte est en attente de validation.</p>
            <p className="mt-1">
              Notre équipe vérifie votre justificatif de diplôme. Tant que votre compte n&apos;est pas validé, vous ne
              pouvez pas recevoir de demandes de coaching ni échanger avec des athlètes. Vous pouvez en attendant{" "}
              <Link href="/programation" className="underline">créer des programmes</Link> et{" "}
              <Link href="/catalog" className="underline">consulter les coachs</Link>.
            </p>
          </div>
        )}

        <ProfileTabs tabs={tabs} active={tab} onChange={setTab} />

        {tab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 stagger-children">
            <div className={cardClass}>
              <div className={cardTitleClass}>
                <span className="w-4 h-px bg-gold" />
                Présentation
              </div>
              <p className="text-ink-muted text-sm leading-relaxed">
                {coach.bio || <span className="italic">Aucune présentation renseignée.</span>}
              </p>
            </div>

            <div className={cardClass}>
              <div className={cardTitleClass}>
                <span className="w-4 h-px bg-gold" />
                Informations
              </div>
              <div className="flex flex-col gap-2.5">
                {[
                  { label: "Identifiant", value: coach.user.username },
                  { label: "Email", value: coach.user.email },
                  { label: "Spécialité", value: coach.specialty },
                  { label: "Statut", value: coach.isApproved ? "Validé" : "En attente" },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between text-sm">
                    <span className="text-ink-muted text-xs">{row.label}</span>
                    <span className="text-ink text-xs font-medium">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {!coach.isApproved && (
              <div className={`${cardClass} md:col-span-2`}>
                <div className={cardTitleClass}>
                  <span className="w-4 h-px bg-gold" />
                  Justificatif de diplôme
                </div>
                <p className="text-ink-muted text-sm">
                  Un justificatif est obligatoire pour valider votre compte. PNG, JPG ou PDF, 10 Mo maximum.
                </p>
                {error && <ErrorBox message={error} />}
                {sent && (
                  <p role="status" className="animate-pop-in text-sm text-success-ink">
                    Document envoyé. Il sera examiné par notre équipe.
                  </p>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,application/pdf"
                  aria-label="Justificatif de diplôme"
                  className="block text-sm text-ink-muted"
                  onChange={(e) => { setFile(e.target.files?.[0] ?? null); setSent(false); }}
                />
                <div>
                  <button type="button" onClick={upload} disabled={!file || uploading} className={primaryBtn}>
                    {uploading ? "Envoi..." : "Envoyer le document"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "athletes" && coach.isApproved && token && <CoachingLinks token={token} role="coach" />}

        {tab === "edit" && token && (
          <div className="grid grid-cols-1 gap-5 stagger-children">
            <CoachDetailsForm
              token={token}
              coachId={coach.id}
              specialty={coach.specialty}
              bio={coach.bio ?? ""}
              tags={coach.tags}
              onSaved={reloadCoach}
            />
            <AccountForm
              token={token}
              userId={coach.user.id}
              username={coach.user.username}
              email={coach.user.email}
              onSaved={(account) => setCoach({ ...coach, user: { ...coach.user, ...account } })}
            />
          </div>
        )}
      </div>
    </div>
  );
}
