"use client";

import { useEffect, useState } from "react";
import { profileApi, ProfileTag } from "./profileApi";

interface TagPickerProps {
  token: string;
  // Names of the selected tags
  value: string[];
  onChange: (names: string[]) => void;
}

// Lets the user pick from the tags that exist: the API ignores unknown tag names
export default function TagPicker({ token, value, onChange }: Readonly<TagPickerProps>) {
  const [tags, setTags] = useState<ProfileTag[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    profileApi
      .listTags(token)
      .then((list) => active && setTags(Array.isArray(list) ? list : []))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [token]);

  if (failed) return <p className="text-xs text-danger-ink">Impossible de charger les tags.</p>;
  if (!tags) return <p className="text-xs text-ink-muted">Chargement des tags…</p>;
  if (tags.length === 0) return <p className="text-xs text-ink-muted">Aucun tag disponible pour le moment.</p>;

  const selected = new Set(value.map((n) => n.toLowerCase()));
  const toggle = (name: string) =>
    onChange(selected.has(name.toLowerCase()) ? value.filter((n) => n.toLowerCase() !== name.toLowerCase()) : [...value, name]);

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Tags">
      {tags.map((tag) => {
        const on = selected.has(tag.name.toLowerCase());
        return (
          <button
            key={tag.id}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(tag.name)}
            className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all ${
              on
                ? "bg-gradient-to-br from-gold to-gold-light text-on-accent border-transparent font-bold"
                : "bg-navy-950 border-gold-border text-ink-muted hover:text-gold-light hover:border-gold"
            }`}
          >
            {tag.name}
          </button>
        );
      })}
    </div>
  );
}
