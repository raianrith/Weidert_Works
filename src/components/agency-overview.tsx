"use client";

import Link from "next/link";
import { useState } from "react";
import { Metrics } from "@/components/metrics";
import { TypeFilters, TypeHeading } from "@/components/type-filters";
import { useStore } from "@/components/store";
import { WorkTable } from "@/components/work-table";
import { actingReviewer } from "@/lib/review";
import { btnBrand } from "@/lib/type-style";

type Kind = "all" | "rock" | "project" | "fix";

export function AgencyOverview() {
  const { items, loading, error, people } = useStore();
  const [kind, setKind] = useState<Kind>("all");
  const reviewerName = actingReviewer(people)?.name ?? "the COO";
  const open = items.filter((item) => !["closed", "declined"].includes(item.status));
  const rocks = open.filter((item) => item.item_type === "rock" && item.status !== "shipped");
  const projects = open.filter((item) => item.item_type === "project");
  const fixes = open.filter((item) => item.item_type === "fix");
  const proposed = items.filter((item) => item.status === "proposed");
  const sections = [
    { id: "rock" as const, title: "Rocks", rows: rocks, empty: "No open rocks yet. Add Q1 rocks from a lead or the COO." },
    { id: "project" as const, title: "Projects", rows: projects, empty: "No open projects." },
    { id: "fix" as const, title: "Fixes", rows: fixes, empty: "No open fixes." },
  ];
  const visible = kind === "all" ? sections : sections.filter((section) => section.id === kind);
  const filters: { id: Kind; label: string; count: number }[] = [
    { id: "all", label: "All", count: rocks.length + projects.length + fixes.length },
    { id: "rock", label: "Rocks", count: rocks.length },
    { id: "project", label: "Projects", count: projects.length },
    { id: "fix", label: "Fixes", count: fixes.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">On the Business</p>
          <h1 className="font-display text-4xl tracking-tight">What the agency is working on</h1>
          <span className="rule mt-3 block h-px w-16 bg-brand" />
        </div>
        <Link href="/new" className={btnBrand}>
          New request
        </Link>
      </div>
      <p className="max-w-3xl text-sm leading-6 text-muted">
        Rocks come first. Discipline leads order the projects and fixes after that. Status is updated here by hand
        until Productive can push it back. The Productive task list ID is saved on each project.
      </p>
      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{error}</p>}
      {loading ? (
        <p className="text-sm text-muted">Loading the board…</p>
      ) : (
        <>
          <Metrics
            figures={[
              { label: "Rocks", value: rocks.length, note: "Always first", tone: "rock" },
              { label: "Projects", value: projects.length, note: "In review or underway", tone: "project" },
              { label: "Fixes", value: fixes.length, note: "With the lead", tone: "fix" },
              { label: "For review", value: proposed.length, note: `With ${reviewerName} for now` },
            ]}
          />
          <TypeFilters value={kind} onChange={setKind} filters={filters} />
          {visible.map((section) => (
            <section key={section.id}>
              <TypeHeading type={section.id}>{section.title}</TypeHeading>
              <WorkTable items={section.rows} empty={section.empty} expandable />
            </section>
          ))}
        </>
      )}
    </div>
  );
}
