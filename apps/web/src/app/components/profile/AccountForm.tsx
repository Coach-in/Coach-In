"use client";

import { useState } from "react";
import { ApiError } from "@/app/programation/lib/api";
import { profileApi } from "./profileApi";
import { cardClass, cardTitleClass, inputClass, labelClass, primaryBtn } from "./ui";

interface AccountFormProps {
  token: string;
  userId: string;
  username: string;
  email: string;
  onSaved: (account: { username: string; email: string }) => void;
}

// Username, email and optional new password (PATCH /users/:id)
export default function AccountForm({ token, userId, username, email, onSaved }: Readonly<AccountFormProps>) {
  const [form, setForm] = useState({ username, email, password: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const set = (field: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setSaved(false);
  };

  const mismatch = form.confirm !== "" && form.confirm !== form.password;
  const tooShort = form.password !== "" && form.password.length < 8;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mismatch || tooShort) return;
    setSaving(true);
    setError("");
    try {
      await profileApi.updateAccount(token, userId, {
        username: form.username.trim(),
        email: form.email.trim(),
        ...(form.password ? { password: form.password } : {}),
      });
      setForm((f) => ({ ...f, password: "", confirm: "" }));
      setSaved(true);
      onSaved({ username: form.username.trim(), email: form.email.trim() });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 409 ? "Cet e-mail est déjà utilisé." : "Impossible d'enregistrer vos informations.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className={cardClass} aria-label="Informations du compte">
      <div className={cardTitleClass}>
        <span className="w-4 h-px bg-gold" />
        Compte
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="acc-username" className={labelClass}>Nom d&apos;utilisateur</label>
        <input id="acc-username" required value={form.username} onChange={(e) => set("username", e.target.value)} className={inputClass} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="acc-email" className={labelClass}>Adresse e-mail</label>
        <input id="acc-email" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} className={inputClass} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="acc-password" className={labelClass}>Nouveau mot de passe</label>
          <input
            id="acc-password"
            type="password"
            autoComplete="new-password"
            placeholder="Laisser vide pour ne pas changer"
            value={form.password}
            onChange={(e) => set("password", e.target.value)}
            className={inputClass}
          />
          {tooShort && <p className="text-danger-ink text-xs">8 caractères minimum.</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="acc-confirm" className={labelClass}>Confirmation</label>
          <input
            id="acc-confirm"
            type="password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={(e) => set("confirm", e.target.value)}
            className={`${inputClass} ${mismatch ? "border-danger-line-strong" : ""}`}
          />
          {mismatch && <p className="text-danger-ink text-xs">Les mots de passe ne correspondent pas.</p>}
        </div>
      </div>

      {error && <p role="alert" className="animate-pop-in text-danger-ink text-xs">{error}</p>}
      {saved && <p role="status" className="animate-pop-in text-success-ink text-xs">Informations enregistrées.</p>}

      <div>
        <button type="submit" disabled={saving || mismatch || tooShort} className={primaryBtn}>
          {saving ? "Enregistrement…" : "Enregistrer le compte"}
        </button>
      </div>
    </form>
  );
}
