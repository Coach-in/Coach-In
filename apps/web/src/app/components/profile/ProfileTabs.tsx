"use client";

interface ProfileTabsProps<T extends string> {
  tabs: { key: T; label: string }[];
  active: T;
  onChange: (key: T) => void;
}

// Equal-width tabs with a gold pill that slides under the active one
export default function ProfileTabs<T extends string>({ tabs, active, onChange }: Readonly<ProfileTabsProps<T>>) {
  const index = Math.max(0, tabs.findIndex((t) => t.key === active));

  return (
    <div
      role="tablist"
      className="relative grid overflow-hidden rounded-xl border border-gold-heavy bg-navy-900"
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 bg-gradient-to-br from-gold to-gold-light shadow-glow transition-transform duration-300 ease-out-soft"
        style={{ width: `${100 / tabs.length}%`, transform: `translateX(${index * 100}%)` }}
      />
      {tabs.map((t) => (
        <button
          key={t.key}
          role="tab"
          type="button"
          aria-selected={active === t.key}
          onClick={() => onChange(t.key)}
          className={`relative z-10 py-3 text-sm font-semibold transition-colors duration-300 active:scale-95 ${
            active === t.key ? "text-navy-950" : "text-ink-muted hover:text-gold-light"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
