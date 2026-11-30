"use client";

import { useState } from "react";
import { profileApi, ProfileTag } from "./profileApi";
import TagPicker from "./TagPicker";
import { cardClass, cardTitleClass, inputClass, labelClass, primaryBtn } from "./ui";

interface AthleteDetailsFormProps {
  token: string;
  athleteId: string;
  age: number;
  goals: string;
  tags: ProfileTag[];
  onSaved: (details: { age: number; goals: string; tagNames: string[] }) => void;
}

// Age, goals and tags of the athlete (PATCH /athletes/:id)
export default function AthleteDetailsForm({ token, athleteId, age, goals, tags, onSaved }: Readonly<AthleteDetailsFormProps>) {
  const [form, setForm] = useState({ age: age ? String(age) : "", goals });
  const [tagNames, setTagNames] = useState(tags.map((t) => t.name));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const details = { age: form.age ? Number.parseInt(form.age, 10) : 0, goals: form.goals.trim(), tagNames };
    try {
      await profileApi.updateAthlete(token, athleteId, details);
      setSaved(true);
      onSaved(details);
    } catch {
      setError("Impossible d'enregistrer votre profil sportif.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className={cardClass} aria-label="Profil sportif">
      <div className={cardTitleClass}>
        <span className="w-4 h-px bg-gold" />
        Profil sportif
      </div>

      <div className="flex flex-col gap-1.5 w-28">
        <label htmlFor="ath-age" className={labelClass}>Âge</label>
        <input
          id="ath-age"
          type="number"
          min={10}
          max={99}
          value={form.age}
          onChange={(e) => { setForm((f) => ({ ...f, age: e.target.value })); setSaved(false); }}
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="ath-goals" className={labelClass}>Objectifs</label>
        <textarea
          id="ath-goals"
          rows={3}
          value={form.goals}
          onChange={(e) => { setForm((f) => ({ ...f, goals: e.target.value })); setSaved(false); }}
          className={`${inputClass} resize-none`}
        />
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
