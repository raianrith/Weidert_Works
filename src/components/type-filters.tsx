"use client";

import { TYPE_STYLE } from "@/lib/type-style";
import type { ItemType } from "@/lib/types";

export type TypeFilter = "all" | ItemType;

export function TypeFilters({
  value,
  onChange,
  filters,
}: {
  value: TypeFilter;
  onChange: (id: TypeFilter) => void;
  filters: { id: TypeFilter; label: string; count: number }[];
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter work">
      {filters.map((filter) => {
        const selected = value === filter.id;
        const tone = filter.id === "all" ? null : TYPE_STYLE[filter.id];
        const countTone = !selected
          ? "text-muted"
          : filter.id === "fix"
            ? "text-ink/60"
            : filter.id === "all"
              ? "text-paper/70"
              : "text-white/75";
        return (
          <button
            key={filter.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(filter.id)}
            className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-sm transition duration-300 ease-out ${
              selected ? tone?.selected ?? "bg-ink text-paper" : "border border-line bg-card text-ink hover:border-ink/20"
            }`}
          >
            {tone && <span className={`mr-2 h-2 w-2 rounded-full ${selected && filter.id !== "fix" ? "bg-white" : tone.dot}`} />}
            {filter.label}
            <span className={`ml-2 tabular-nums ${countTone}`}>{filter.count}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TypeHeading({ type, children }: { type: ItemType; children: React.ReactNode }) {
  const tone = TYPE_STYLE[type];
  return (
    <h2 className="mb-3 flex items-center gap-2.5 font-display text-2xl">
      <span className={`h-3 w-3 rounded-sm ${tone.dot}`} aria-hidden />
      {children}
    </h2>
  );
}
