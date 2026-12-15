"use client";

import { useState } from "react";
import { AdminTabs } from "@/components/admin-tabs";
import { MultiSelectMenu, SelectMenu } from "@/components/select-menu";
import { useStore } from "@/components/store";
import { roleName } from "@/lib/activity";
import { supabase } from "@/lib/supabase";

export default function RolesPage() {
  const { people, roles, disciplines, refresh } = useStore();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const roleOptions = roles.map((role) => ({ value: role.slug, label: role.name }));

  async function changeRole(id: string, role: string) {
    if (!supabase) return;
    setBusy(id);
    setError(null);
    const { error: updateError } = await supabase.from("people").update({ role }).eq("id", id);
    setBusy(null);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    await refresh();
  }

  async function setLead(personId: string, disciplineId: string, lead: boolean) {
    if (!supabase) return;
    setBusy(disciplineId);
    setError(null);
    const { error: updateError } = await supabase
      .from("disciplines")
      .update({ owner_id: lead ? personId : null })
      .eq("id", disciplineId);
    setBusy(null);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    await refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Admin Hub</p>
        <h1 className="font-display text-4xl tracking-tight">Roles</h1>
        <span className="rule mt-3 block h-px w-16 bg-brand" />
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Change the role assigned to someone, and which disciplines they lead. A discipline has one lead.
        </p>
      </div>
      <AdminTabs />
      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{error}</p>}

      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-[11px] uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-5 py-3 font-medium">Person</th>
              <th className="px-5 py-3 font-medium">Role</th>
              <th className="px-5 py-3 font-medium">Leads</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => {
              const leading = disciplines.filter((discipline) => discipline.owner_id === person.id).map((discipline) => discipline.id);
              return (
                <tr key={person.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3">
                    <span className="font-medium">{person.name}</span>
                    <span className="mt-0.5 block text-xs text-muted">{person.email || "No account yet"}</span>
                  </td>
                  <td className="px-5 py-3">
                    <SelectMenu
                      ariaLabel={`Role for ${person.name}`}
                      variant="compact"
                      className="max-w-56"
                      value={person.role}
                      disabled={busy === person.id}
                      onChange={(role) => void changeRole(person.id, role)}
                      options={
                        roleOptions.some((option) => option.value === person.role)
                          ? roleOptions
                          : [...roleOptions, { value: person.role, label: roleName(roles, person.role) }]
                      }
                    />
                  </td>
                  <td className="px-5 py-3">
                    <MultiSelectMenu
                      ariaLabel={`Disciplines ${person.name} leads`}
                      className="w-56"
                      values={leading}
                      disabled={busy === person.id}
                      onToggle={(disciplineId, lead) => void setLead(person.id, disciplineId, lead)}
                      options={disciplines.map((discipline) => {
                        const owner = people.find((other) => other.id === discipline.owner_id);
                        const taken = owner && owner.id !== person.id;
                        return {
                          value: discipline.id,
                          label: discipline.name,
                          hint: taken ? owner.name : undefined,
                        };
                      })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
