"use client";

import { useState } from "react";
import { StatusBoard } from "@/components/status-board";
import { TypeFilters, type TypeFilter } from "@/components/type-filters";
import { useStore } from "@/components/store";
import { actingReviewer } from "@/lib/review";

export default function BoardPage() {
  const { items, loading, people } = useStore();
  const [kind, setKind] = useState<TypeFilter>("all");
  const reviewer = actingReviewer(people);
  const filters: { id: TypeFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: items.length },
    { id: "rock", label: "Rocks", count: items.filter((item) => item.item_type === "rock").length },
    { id: "project", label: "Projects", count: items.filter((item) => item.item_type === "project").length },
    { id: "fix", label: "Fixes", count: items.filter((item) => item.item_type === "fix").length },
  ];
  const shown = kind === "all" ? items : items.filter((item) => item.item_type === kind);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">{reviewer?.name ?? "COO"}</p>
        <h1 className="font-display text-4xl tracking-tight">By status</h1>
        <span className="rule mt-3 block h-px w-16 bg-brand" />
        <p className="mt-2 text-sm text-muted">Drag a card into another column. Click a card to open it.</p>
      </div>
      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : (
        <>
          <TypeFilters value={kind} onChange={setKind} filters={filters} />
          <StatusBoard items={shown} />
        </>
      )}
    </div>
  );
}
