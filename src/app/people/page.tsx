"use client";

import Link from "next/link";
import { AdminTabs } from "@/components/admin-tabs";
import { useStore } from "@/components/store";
import { roleName } from "@/lib/activity";
import { supabase } from "@/lib/supabase";

export default function PeoplePage() {
  const { people, roles, disciplines, items, refresh } = useStore();

  async function toggle(id: string, active: boolean) {
    if (!supabase) return;
    await supabase.from("people").update({ active }).eq("id", id);
    await refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Admin Hub</p>
        <h1 className="font-display text-4xl tracking-tight">People and disciplines</h1>
        <span className="rule mt-3 block h-px w-16 bg-brand" />
        <p className="mt-2 max-w-2xl text-sm text-muted">
          The roster and the queues they own. Active users shows who is signed in and how the work is split. Roles is where names and assignments change.
        </p>
      </div>
      <AdminTabs />
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-[11px] uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-3 py-3 font-medium">Role</th>
              <th className="px-3 py-3 font-medium">Open work</th>
              <th className="px-5 py-3 font-medium">Active</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => {
              const open = items.filter(
                (item) =>
                  (item.owner_id === person.id || item.requester_name === person.name) &&
                  !["closed", "declined"].includes(item.status),
              ).length;
              const owns = disciplines.some((discipline) => discipline.owner_id === person.id);
              return (
                <tr key={person.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 font-medium">
                    {owns ? (
                      <Link href={`/home/${person.id}`} className="hover:text-copper">
                        {person.name}
                      </Link>
                    ) : (
                      person.name
                    )}
                    {person.email && <span className="mt-0.5 block text-xs text-muted">{person.email}</span>}
                    {!person.active && <span className="mt-0.5 block text-xs text-copper">Needs a new owner</span>}
                  </td>
                  <td className="px-3 py-3 text-muted">{roleName(roles, person.role)}</td>
                  <td className="px-3 py-3">{open}</td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => toggle(person.id, !person.active)}
                      className={`rounded-full px-3 py-1 text-xs ${person.active ? "bg-lime-100 text-moss" : "bg-stone-200 text-stone-700"}`}
                    >
                      {person.active ? "Active" : "Inactive"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {disciplines.map((discipline) => {
          const owner = people.find((person) => person.id === discipline.owner_id);
          return (
            <article key={discipline.id} className="rounded-2xl border border-line bg-card p-4">
              <h2 className="font-medium">{discipline.name}</h2>
              <p className="mt-1 text-sm text-muted">
                {owner ? (
                  <Link href={`/home/${owner.id}`} className="hover:text-copper">
                    {owner.name}
                  </Link>
                ) : (
                  "Unassigned"
                )}
                {owner && !owner.active ? " · inactive" : ""}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
