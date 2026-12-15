"use client";

import { useStore } from "@/components/store";
import { WorkTable } from "@/components/work-table";

export default function MinePage() {
  const { actor, items } = useStore();
  const mine = actor ? items.filter((item) => item.requester_name === actor.name) : [];
  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Requester</p>
        <h1 className="font-display text-4xl tracking-tight">My requests</h1>
        <span className="rule mt-3 block h-px w-16 bg-brand" />
        <p className="mt-2 text-sm text-muted">
          {actor ? `Showing requests submitted as ${actor.name}.` : "Choose your name in the sidebar."}
        </p>
      </div>
      <WorkTable items={mine} empty={actor ? "You have not submitted anything yet." : "Choose who you are first."} />
    </div>
  );
}
