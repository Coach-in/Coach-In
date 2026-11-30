"use client";

import { useState } from "react";
import { answerErrorMessage, Relationship, relationshipsApi } from "../lib/relationships";
import { dangerButton, primaryButton, secondaryButton } from "./ui";

interface AnswerButtonsProps {
  token: string;
  relationshipId: string;
  onAnswered: (updated: Relationship) => void;
}

// Accept / refuse a pending request (coach only). Refusing asks for a second click.
export function AnswerButtons({ token, relationshipId, onAnswered }: Readonly<AnswerButtonsProps>) {
  const [busy, setBusy] = useState<"accept" | "refuse" | null>(null);
  const [confirmRefuse, setConfirmRefuse] = useState(false);
  const [error, setError] = useState("");

  const answer = async (kind: "accept" | "refuse") => {
    setBusy(kind);
    setError("");
    try {
      const updated =
        kind === "accept"
          ? await relationshipsApi.accept(token, relationshipId)
          : await relationshipsApi.refuse(token, relationshipId);
      onAnswered(updated);
    } catch (err) {
      setError(answerErrorMessage(err));
    } finally {
      setBusy(null);
      setConfirmRefuse(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {confirmRefuse ? (
          <>
            <span className="text-xs text-ink-muted">Refuser cette demande ?</span>
            <button type="button" className={dangerButton} disabled={busy !== null} onClick={() => answer("refuse")}>
              {busy === "refuse" ? "Refus…" : "Confirmer le refus"}
            </button>
            <button
              type="button"
              className={secondaryButton}
              disabled={busy !== null}
              onClick={() => setConfirmRefuse(false)}
            >
              Annuler
            </button>
          </>
        ) : (
          <>
            <button type="button" className={primaryButton} disabled={busy !== null} onClick={() => answer("accept")}>
              {busy === "accept" ? "Acceptation…" : "Accepter"}
            </button>
            <button
              type="button"
              className={dangerButton}
              disabled={busy !== null}
              onClick={() => setConfirmRefuse(true)}
            >
              Refuser
            </button>
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs text-danger-ink">
          {error}
        </p>
      )}
    </div>
  );
}
