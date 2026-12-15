"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Metrics } from "@/components/metrics";
import { TypeHeading } from "@/components/type-filters";
import { useStore } from "@/components/store";
import { WorkTable } from "@/components/work-table";
import { actingReviewer } from "@/lib/review";
import { saveWorkOrder } from "@/lib/reorder";
import { btnBrand } from "@/lib/type-style";
import type { ItemType, WorkItem } from "@/lib/types";

const closed = ["closed", "declined"];

export function OwnerHome({ personId }: { personId: string }) {
  const { people, disciplines, items, actor, loading, error, refresh } = useStore();
  const [orderError, setOrderError] = useState<string | null>(null);
  const person = people.find((row) => row.id === personId);
  const reviewer = actingReviewer(people);
  const reviewing = reviewer?.id === personId;
  const owned = disciplines.filter((discipline) => discipline.owner_id === personId);
  const mine = actor?.id === personId;

  const review = useMemo(() => {
    if (!reviewing) return [];
    const ownedIds = new Set(owned.map((discipline) => discipline.id));
    const cooIds = new Set(
      disciplines
        .filter((discipline) => people.some((row) => row.id === discipline.owner_id && row.role === "coo"))
        .map((discipline) => discipline.id),
    );
    return items.filter((item) => {
      if (closed.includes(item.status)) return false;
      if (item.status === "proposed") return true;
      return cooIds.has(item.discipline_id) && !ownedIds.has(item.discipline_id);
    });
  }, [disciplines, items, owned, people, reviewing]);
  const queue = useMemo(() => {
    const reviewIds = new Set(review.map((item) => item.id));
    return items.filter(
      (item) =>
        owned.some((discipline) => discipline.id === item.discipline_id) &&
        !closed.includes(item.status) &&
        !reviewIds.has(item.id),
    );
  }, [items, owned, review]);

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

  if (loading) return <p className="text-sm text-muted">Loading…</p>;
  if (!person || owned.length === 0) {
    return <p className="text-sm text-muted">This person does not own a discipline.</p>;
  }

  const rocks = queue.filter((item) => item.item_type === "rock");
  const projects = queue.filter((item) => item.item_type === "project");
  const fixes = queue.filter((item) => item.item_type === "fix");
  const proposedItems = review.filter((item) => item.status === "proposed");
  const otherReview = review.filter((item) => item.status !== "proposed");
  const parkedCount = [...queue, ...otherReview].filter((item) => item.status === "parked").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
            {owned.map((discipline) => discipline.name).join(" · ")}
          </p>
          <h1 className="font-display text-4xl tracking-tight">{person.name}</h1>
          <span className="rule mt-3 block h-px w-16 bg-brand" />
        </div>
        <Link href="/new" className={btnBrand}>
          New request
        </Link>
      </div>
      <p className="max-w-3xl text-sm leading-6 text-muted">
        {reviewing
          ? mine
            ? "Proposed work is waiting for your decision. Parked work is on hold and stays in the lists below. Your disciplines are the open work you order."
            : `Proposed work is waiting for ${person.name}’s decision. Parked work is on hold and stays in the lists below.`
          : mine
            ? `This is your queue. Rocks, projects, and fixes are listed on their own. Projects wait for ${reviewer?.name ?? "the COO"} before they are approved.`
            : `This is ${person.name}’s queue. Rocks, projects, and fixes are listed on their own. Projects wait for ${reviewer?.name ?? "the COO"} before they are approved.`}
      </p>
      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{error}</p>}
      {orderError && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{orderError}</p>}
      <Metrics
        figures={
          reviewing
            ? [
                { label: "Proposed", value: proposedItems.length, note: mine ? "Awaiting your review" : `Awaiting ${person.name}'s review` },
                { label: "Parked", value: parkedCount, note: "On hold, still open" },
                {
                  label: mine ? "Your disciplines" : "Their disciplines",
                  value: queue.length,
                  note: mine ? "Open work you order" : "Open work they order",
                },
                { label: "Rocks", value: rocks.length, note: "Always first", tone: "rock" as const },
              ]
            : [
                {
                  label: "In queue",
                  value: queue.length,
                  note: mine ? "Yours to order" : "Open in this discipline",
                },
                { label: "Projects", value: projects.length, note: "In review or underway", tone: "project" as const },
                { label: "Fixes", value: fixes.length, note: "With the lead", tone: "fix" as const },
                { label: "Rocks", value: rocks.length, note: "Always first", tone: "rock" as const },
              ]
        }
      />
      {reviewing && (
        <section>
          <h2 className="mb-1 font-display text-2xl">
            Proposed{" "}
            <span className="font-sans text-base font-normal text-muted">
              {mine ? "(awaiting your review)" : `(awaiting ${person.name}'s review)`}
            </span>
          </h2>
          <p className="mb-3 text-sm text-muted">
            {mine ? "These are waiting for you to approve, park, or decline." : `These are waiting for ${person.name} to approve, park, or decline.`}
          </p>
          <WorkTable
            items={proposedItems}
            empty="Nothing is waiting for a decision."
            expandable
            onReorder={mine ? reorder : undefined}
          />
        </section>
      )}
      {reviewing && otherReview.length > 0 && (
        <section>
          <h2 className="mb-1 font-display text-2xl">Other COO work</h2>
          <p className="mb-3 text-sm text-muted">
            {mine
              ? "Open work in a COO discipline outside the ones you own."
              : `Open work in a COO discipline ${person.name} does not own.`}
          </p>
          <WorkTable items={otherReview} empty="Nothing else is on this desk." expandable onReorder={mine ? reorder : undefined} />
        </section>
      )}
      {(
        [
          { type: "rock" as ItemType, title: "Rocks", rows: rocks, empty: "No open rocks in this queue." },
          { type: "project" as ItemType, title: "Projects", rows: projects, empty: "No open projects in this queue." },
          { type: "fix" as ItemType, title: "Fixes", rows: fixes, empty: "No open fixes in this queue." },
        ]
      ).map((section) => (
          <section key={section.type}>
            <TypeHeading type={section.type}>{section.title}</TypeHeading>
            <WorkTable
              items={section.rows}
              empty={section.empty}
              expandable
              onReorder={mine ? reorder : undefined}
            />
          </section>
        ))}
    </div>
  );
}
