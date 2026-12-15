"use client";

import { useMemo, useState } from "react";
import { WorkTable } from "@/components/work-table";
import { useStore } from "@/components/store";
import { actingReviewer } from "@/lib/review";
import { saveWorkOrder } from "@/lib/reorder";
import type { WorkItem } from "@/lib/types";

export default function AwaitingReviewPage() {
  const { items, people, actor, loading, error, refresh } = useStore();
  const [orderError, setOrderError] = useState<string | null>(null);
  const reviewer = actingReviewer(people);
  const mine = Boolean(actor && (actor.role === "coo" || actor.id === reviewer?.id));
  const rows = useMemo(() => items.filter((item) => item.status === "proposed"), [items]);

  async function reorder(ordered: WorkItem[]) {
    try {
      await saveWorkOrder(ordered);
      setOrderError(null);
    } catch (caught) {
      setOrderError(caught instanceof Error ? caught.message : "Could not save the new order.");
      throw caught;
    } finally {
      await refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">On the Business</p>
        <h1 className="font-display text-4xl tracking-tight">Awaiting Review</h1>
        <span className="rule mt-3 block h-px w-16 bg-brand" />
      </div>
      <p className="max-w-3xl text-sm leading-6 text-muted">
        Proposed work waiting for {mine ? "you" : reviewer?.name ?? "the COO"} to approve, park, or decline.
      </p>
      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{error}</p>}
      {orderError && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{orderError}</p>}
      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : (
        <WorkTable
          items={rows}
          empty="Nothing is waiting for a decision."
          expandable
          onReorder={mine ? reorder : undefined}
        />
      )}
    </div>
  );
}
