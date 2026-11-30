import Link from "next/link";
import { initials, RelationshipStatus, STATUS_LABEL } from "../lib/relationships";

const STATUS_CLASS: Record<RelationshipStatus, string> = {
  pending: "bg-warning-surface border-warning-line text-warning-ink",
  accepted: "bg-success-surface border-success-line text-success-ink",
  refused: "bg-danger-surface border-danger-line text-danger-ink",
};

export function StatusBadge({ status }: { status: RelationshipStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold ${STATUS_CLASS[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Avatar({ username, size = "md" }: { username?: string | null; size?: "sm" | "md" | "lg" }) {
  const dims = { sm: "h-9 w-9 text-xs", md: "h-11 w-11 text-sm", lg: "h-16 w-16 text-xl" }[size];
  return (
    <span
      aria-hidden
      className={`font-display flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold to-gold-light font-black text-on-accent ${dims}`}
    >
      {initials(username)}
    </span>
  );
}

export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16" role="status">
      <span className="h-7 w-7 animate-spin rounded-full border-2 border-gold-soft border-t-gold" />
      <p className="text-sm text-ink-muted">{label}</p>
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border border-danger-line bg-danger-surface p-4 text-sm text-danger-ink">
      {message}
    </div>
  );
}

export function Gate({ title, text, cta, href }: { title: string; text: string; cta: string; href: string }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-navy-950 px-4">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-gold-border bg-navy-900 px-8 py-10 text-center shadow-glow animate-item-in">
        <h1 className="font-display text-xl font-bold text-ink">{title}</h1>
        <p className="text-sm leading-relaxed text-ink-muted">{text}</p>
        <Link
          href={href}
          className="rounded-lg bg-gradient-to-br from-gold to-gold-light px-5 py-2.5 text-sm font-bold text-on-accent transition-all hover:-translate-y-0.5 hover:shadow-glow"
        >
          {cta}
        </Link>
      </div>
    </div>
  );
}

export const primaryButton =
  "rounded-lg bg-gradient-to-br from-gold to-gold-light px-4 py-2 text-xs font-bold text-on-accent transition-all hover:-translate-y-0.5 hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none";

export const secondaryButton =
  "rounded-lg border border-gold-border px-4 py-2 text-xs font-semibold text-gold transition-colors hover:border-gold-active hover:text-gold-light disabled:cursor-not-allowed disabled:opacity-50";

export const dangerButton =
  "rounded-lg border border-danger-line bg-danger-surface px-4 py-2 text-xs font-semibold text-danger-ink transition-colors hover:bg-danger-surface-hover hover:border-danger-line-strong disabled:cursor-not-allowed disabled:opacity-50";
