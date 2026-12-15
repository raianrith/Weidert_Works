"use client";

import { useMemo, useState } from "react";
import { SelectMenu } from "@/components/select-menu";
import { useStore } from "@/components/store";
import { WorkTable } from "@/components/work-table";
import { saveWorkOrder } from "@/lib/reorder";
import type { WorkItem } from "@/lib/types";

export default function QueuePage() {
  const { disciplines, items, people, refresh } = useStore();
  const [disciplineId, setDisciplineId] = useState(disciplines[0]?.id || "");
  const [orderError, setOrderError] = useState<string | null>(null);
  const selected = disciplineId || disciplines[0]?.id || "";
  const discipline = disciplines.find((item) => item.id === selected);
  const owner = people.find((person) => person.id === discipline?.owner_id);
  const rows = useMemo(
    () => items.filter((item) => item.discipline_id === selected && !["closed", "declined"].includes(item.status)),
    [items, selected],
  );

  async function reorder(ordered: WorkItem[]) {
    try {
      await saveWorkOrder(ordered);
      setOrderError(null);
    } catch (error) {
      setOrderError(error instanceof Error ? error.message : "Could not save the new order.");
      throw error;
    } finally {
      await refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Discipline lead</p>
          <h1 className="font-display text-4xl tracking-tight">By discipline</h1>
          <span className="rule mt-3 block h-px w-16 bg-brand" />
        </div>
        <label className="text-sm">
          Queue
          <SelectMenu
            ariaLabel="Queue"
            variant="compact"
            className="ml-2 w-56"
            value={selected}
            onChange={setDisciplineId}
            options={disciplines.map((item) => ({ value: item.id, label: item.name }))}
          />
        </label>
      </div>
      <p className="text-sm text-muted">
        {owner ? `${owner.name} orders this queue after rocks.` : "This queue does not have an owner yet."}{" "}
        {rows.length > 1 ? "Drag a row to change the order." : ""}{" "}
        {owner && !owner.active ? "This owner is inactive, so their work needs a new name." : ""}
      </p>
      {orderError && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{orderError}</p>}
      <WorkTable items={rows} empty="Nothing open in this discipline." expandable onReorder={reorder} />
    </div>
  );
}
