"use client";

import type { ReactNode } from "react";
import { useCountUp } from "./useCountUp";
import type { ProfileTag } from "./profileApi";

export interface HeroStat {
  n: number;
  l: string;
}

interface ProfileHeroProps {
  initials: string;
  username: string;
  email: string;
  badges: ReactNode;
  stats: HeroStat[];
  tags: ProfileTag[];
  // Top-right corner of the cover (logout button)
  action?: ReactNode;
}

function Stat({ stat, first }: Readonly<{ stat: HeroStat; first: boolean }>) {
  const n = useCountUp(stat.n);
  return (
    <div className={`px-5 py-3 text-center ${first ? "" : "border-l border-gold-border"}`}>
      <div className="font-display text-lg font-bold text-gold-light tabular-nums">{n}</div>
      <div className="text-[0.65rem] text-ink-muted tracking-wide">{stat.l}</div>
    </div>
  );
}

// Cover, avatar, identity, key figures and tags: the top card of both profile pages
export default function ProfileHero({ initials, username, email, badges, stats, tags, action }: Readonly<ProfileHeroProps>) {
  return (
    <div className="relative rounded-2xl overflow-hidden border border-gold-heavy bg-navy-900 animate-fade-up">
      <div className="cover-gradient h-28 w-full" />
      {action && <div className="absolute top-4 right-4 rounded-lg bg-navy-950/70 backdrop-blur-sm">{action}</div>}

      <div className="px-6 pb-6">
        <div className="flex items-end justify-between -mt-8 mb-4">
          <div className="font-display w-16 h-16 rounded-full bg-gradient-to-br from-gold to-gold-light flex items-center justify-center text-navy-950 font-black text-xl border-4 border-navy-900 animate-pop-in transition-shadow duration-300 hover:shadow-glow-lg">
            {initials}
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-bold text-ink">@{username}</h1>
            <p className="text-ink-muted text-sm mt-0.5">{email}</p>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">{badges}</div>
          </div>

          <div className="flex gap-0 border border-gold-border rounded-xl overflow-hidden">
            {stats.map((s, i) => (
              <Stat key={s.l} stat={s} first={i === 0} />
            ))}
          </div>
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4 stagger-children">
            {tags.map((tag) => (
              <span
                key={tag.id}
                className="flex items-center gap-1.5 text-[0.7rem] font-medium px-2.5 py-1 rounded-lg bg-gold-muted border border-gold-soft text-gold transition-transform duration-200 hover:-translate-y-0.5"
              >
                {tag.name}
                {tag.category && <span className="text-[0.6rem] text-ink-muted font-normal">{tag.category.name}</span>}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
