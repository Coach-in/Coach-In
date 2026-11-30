"use client";

import { useState } from "react";
import { profileApi, ProfileTag } from "./profileApi";
import TagPicker from "./TagPicker";
import { cardClass, cardTitleClass, inputClass, labelClass, primaryBtn } from "./ui";

interface CoachDetailsFormProps {
  token: string;
  coachId: string;
  specialty: string;
  bio: string;
  tags: ProfileTag[];
  onSaved: (details: { specialty: string; bio: string; tagNames: string[] }) => void;
}

// Specialty, presentation and tags of the coach (PATCH /coachs/:id)
export default function CoachDetailsForm({ token, coachId, specialty, bio, tags, onSaved }: Readonly<CoachDetailsFormProps>) {
  const [form, setForm] = useState({ specialty, bio });
  const [tagNames, setTagNames] = useState(tags.map((t) => t.name));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const change = (field: "specialty" | "bio", value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setSaved(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const details = { specialty: form.specialty.trim(), bio: form.bio.trim(), tagNames };
    try {
      await profileApi.updateCoach(token, coachId, details);
      setSaved(true);
      onSaved(details);
    } catch {
      setError("Impossible d'enregistrer votre profil coach.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className={cardClass} aria-label="Profil coach">
      <div className={cardTitleClass}>
        <span className="w-4 h-px bg-gold" />
        Profil coach
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="coach-specialty" className={labelClass}>Spécialité</label>
        <input id="coach-specialty" required value={form.specialty} onChange={(e) => change("specialty", e.target.value)} className={inputClass} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="coach-bio" className={labelClass}>Présentation</label>
        <textarea id="coach-bio" rows={5} value={form.bio} onChange={(e) => change("bio", e.target.value)} className={`${inputClass} resize-none`} />
      </div>
      <div className="flex flex-col gap-2">
        <span className={labelClass}>Tags</span>
        <TagPicker token={token} value={tagNames} onChange={(names) => { setTagNames(names); setSaved(false); }} />
      </div>

      {error && <p role="alert" className="animate-pop-in text-danger-ink text-xs">{error}</p>}
      {saved && <p role="status" className="animate-pop-in text-success-ink text-xs">Profil enregistré.</p>}

      <div>
        <button type="submit" disabled={saving} className={primaryBtn}>
          {saving ? "Enregistrement…" : "Enregistrer le profil"}
        </button>
      </div>
    </form>
  );
}
