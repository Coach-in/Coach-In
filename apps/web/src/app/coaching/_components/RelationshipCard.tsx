import Link from "next/link";
import { counterpart, formatDate, Relationship } from "../lib/relationships";
import { AnswerButtons } from "./AnswerButtons";
import { Avatar, secondaryButton, StatusBadge } from "./ui";

interface RelationshipCardProps {
  relationship: Relationship;
  viewerRole: "athlete" | "coach";
  token: string;
  onAnswered: (updated: Relationship) => void;
}

export function RelationshipCard({ relationship, viewerRole, token, onAnswered }: Readonly<RelationshipCardProps>) {
  const other = counterpart(relationship, viewerRole);
  const athlete = relationship.athlete;
  const coach = relationship.coach;
  const canAnswer = viewerRole === "coach" && relationship.status === "pending";

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-gold-border bg-navy-900 p-5 transition-colors hover:border-gold-active animate-item-in">
      <div className="flex items-start gap-3">
        <Avatar username={other.user?.username} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display truncate text-base font-bold text-ink">{other.user?.username}</h3>
            <StatusBadge status={relationship.status} />
          </div>
          <p className="mt-0.5 text-xs text-ink-subtle">
            {viewerRole === "coach" ? "Demande reçue le " : "Demande envoyée le "}
            {formatDate(relationship.createdAt)}
          </p>
        </div>
      </div>

      {viewerRole === "coach" ? (
        <div className="space-y-1 text-[0.82rem] text-ink-body">
          {athlete.age != null && <p>{athlete.age} ans</p>}
          <p className="text-ink-muted">{athlete.goals || "Aucun objectif renseigné."}</p>
        </div>
      ) : (
        <div className="space-y-1 text-[0.82rem]">
          {coach.specialty && <p className="font-medium text-gold">{coach.specialty}</p>}
          {coach.bio && <p className="line-clamp-2 text-ink-muted">{coach.bio}</p>}
        </div>
      )}

      {other.tags && other.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {other.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-md border border-gold-soft bg-gold-muted px-2 py-0.5 text-[0.68rem] font-medium text-gold"
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-gold-border pt-4">
        {canAnswer ? (
          <AnswerButtons token={token} relationshipId={relationship.id} onAnswered={onAnswered} />
        ) : relationship.status === "accepted" ? (
          <Link href={`/messages?relationship=${relationship.id}`} className={secondaryButton}>
            Messages
          </Link>
        ) : (
          <span />
        )}
        <Link
          href={`/relationships/${relationship.id}`}
          className="text-[0.75rem] font-semibold text-gold transition-colors hover:text-gold-light"
        >
          Détails →
        </Link>
      </div>
    </article>
  );
}
