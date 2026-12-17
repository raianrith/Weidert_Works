"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { actingReviewer } from "@/lib/review";
import { missingForActive, ownsItemDiscipline, statusBlockReason } from "@/lib/rules";
import { APP_AREAS, isSolutionsDirectory, REQUEST_PURPOSES } from "@/lib/solutions-directory";
import {
  DEFAULT_TASKS,
  PRODUCTIVE_PROJECT,
  STATUS_LABEL,
  STATUSES,
  TYPE_LABEL,
  type Status,
  type WorkItem,
} from "@/lib/types";
import { btnBrand, TYPE_STYLE } from "@/lib/type-style";
import { OwnerSelect } from "./owner-select";
import { SelectMenu } from "./select-menu";
import { useStore } from "./store";

const field =
  "mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-copper";

export function WorkEditor({ item }: { item: WorkItem }) {
  const { people, disciplines, personName, refresh, actor } = useStore();
  const [draft, setDraft] = useState<WorkItem>(item);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDraft(item);
  }, [item]);

  const discipline = disciplines.find((row) => row.id === item.discipline_id);
  const directory = isSolutionsDirectory(draft.discipline_id, disciplines);
  const ownerRecord = people.find((person) => person.id === draft.owner_id);
  const missing = missingForActive(draft, disciplines);

  function set<K extends keyof WorkItem>(key: K, value: WorkItem[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  async function save(next?: Partial<WorkItem>) {
    if (!supabase || !draft) return;
    setBusy(true);
    setMessage(null);
    const payload = { ...draft, ...next };
    const { error } = await supabase
      .from("work_items")
      .update({
        title: payload.title,
        description: payload.description,
        attachment_url: payload.attachment_url,
        item_type: payload.item_type,
        breadth: payload.breadth,
        discipline_id: payload.discipline_id,
        status: payload.status,
        owner_id: payload.owner_id,
        decline_reason: payload.decline_reason,
        problem: payload.problem,
        scope: payload.scope,
        definition_of_done: payload.definition_of_done,
        success_measure: payload.success_measure,
        review_date: payload.review_date || null,
        affected: payload.affected,
        estimated_hours: payload.estimated_hours,
        target_date: payload.target_date || null,
        documentation_url: payload.documentation_url,
        productive_task_list_id: payload.productive_task_list_id,
        request_purpose: payload.request_purpose,
        app_area: payload.app_area,
        request_notes: payload.request_notes,
        impact: payload.impact,
        elt_confirmed: payload.elt_confirmed,
        sort_order: payload.sort_order,
      })
      .eq("id", draft.id);
    setBusy(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    setDraft(payload);
    setMessage("Saved.");
    await refresh();
  }

  async function changeStatus(status: Status) {
    const blocked = statusBlockReason(draft, status, disciplines);
    if (blocked) {
      setMessage(blocked);
      return;
    }
    await save({ status });
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em]">
          <span className={TYPE_STYLE[draft.item_type].label}>{TYPE_LABEL[draft.item_type]}</span>
          <span className="text-muted"> · {discipline?.name} · {STATUS_LABEL[draft.status]}</span>
        </p>
        <input
          className="mt-1 w-full bg-transparent font-display text-4xl tracking-tight outline-none"
          value={draft.title}
          onChange={(event) => set("title", event.target.value)}
          aria-label="Title"
        />
        <span className="rule mt-3 block h-1 w-16 rounded-full" style={{ background: TYPE_STYLE[draft.item_type].hex }} />
        <p className="mt-2 text-sm text-muted">
          Submitted by {item.requester_name}. Owner: {personName(draft.owner_id)}
          {ownerRecord && !ownerRecord.active ? " (inactive — assign someone else)" : ""}.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4 rounded-2xl border border-line bg-card p-5 shadow-card">
          <label className="block text-sm font-medium">
            Description
            <textarea className={`${field} min-h-28`} value={draft.description} onChange={(event) => set("description", event.target.value)} />
          </label>
          <label className="block text-sm font-medium">
            Link
            <input className={field} value={draft.attachment_url || ""} onChange={(event) => set("attachment_url", event.target.value || null)} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Owner
              <OwnerSelect
                item={draft}
                people={people}
                disabled={busy}
                variant="field"
                className="mt-1.5"
                onChange={(ownerId) => {
                  set("owner_id", ownerId);
                  if (ownsItemDiscipline(actor?.id, draft.discipline_id, disciplines)) void save({ owner_id: ownerId });
                }}
              />
            </label>
            <label className="text-sm font-medium">
              Discipline
              <SelectMenu
                ariaLabel="Discipline"
                className="mt-1.5"
                value={draft.discipline_id}
                onChange={(value) => set("discipline_id", value)}
                options={disciplines.map((row) => ({ value: row.id, label: row.name }))}
              />
            </label>
          </div>

          <h2 className="pt-2 font-display text-2xl">{directory ? "Solutions Directory" : "Project details"}</h2>
          <p className="text-sm text-muted">
            {directory
              ? "These details stay with the request. A project still needs a documentation link before it can be Shipped."
              : "Required before Active. A project cannot move to Shipped without a documentation link."}
          </p>
          {directory ? (
            <>
              <label className="block text-sm font-medium">
                What is this for?
                <SelectMenu
                  ariaLabel="What is this for?"
                  className="mt-1.5"
                  keepOrder
                  placeholder="Select a category..."
                  value={draft.request_purpose || ""}
                  onChange={(value) => set("request_purpose", value || null)}
                  options={REQUEST_PURPOSES.map((purpose) => ({ value: purpose, label: purpose }))}
                />
              </label>
              <label className="block text-sm font-medium">
                Where in the app?
                <SelectMenu
                  ariaLabel="Where in the app?"
                  className="mt-1.5"
                  keepOrder
                  placeholder="Select where in the app..."
                  value={draft.app_area || ""}
                  onChange={(value) => set("app_area", value || null)}
                  options={APP_AREAS.map((area) => ({ value: area, label: area }))}
                />
              </label>
              <label className="block text-sm font-medium">
                What should we know?
                <textarea
                  className={field}
                  value={draft.request_notes || ""}
                  placeholder="Describe the change, bug, or content gap"
                  onChange={(event) => set("request_notes", event.target.value)}
                />
              </label>
              <label className="block text-sm font-medium">
                Impact
                <textarea
                  className={field}
                  value={draft.impact || ""}
                  placeholder="Who is blocked? How often does this come up?"
                  onChange={(event) => set("impact", event.target.value)}
                />
              </label>
            </>
          ) : (
            <>
              <label className="block text-sm font-medium">
                Impact Statement/The 'Why'
                <textarea className={field} value={draft.problem || ""} onChange={(event) => set("problem", event.target.value)} />
              </label>
              <label className="block text-sm font-medium">
                Scope, in and out
                <textarea className={field} value={draft.scope || ""} onChange={(event) => set("scope", event.target.value)} />
              </label>
              <label className="block text-sm font-medium">
                Definition of done
                <textarea className={field} value={draft.definition_of_done || ""} onChange={(event) => set("definition_of_done", event.target.value)} />
              </label>
              <label className="block text-sm font-medium">
                Success measure
                <input className={field} value={draft.success_measure || ""} onChange={(event) => set("success_measure", event.target.value)} />
              </label>
            </>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Review date
              <input type="date" className={field} value={draft.review_date || ""} onChange={(event) => set("review_date", event.target.value)} />
            </label>
            <label className="text-sm font-medium">
              Target date
              <input type="date" className={field} value={draft.target_date || ""} onChange={(event) => set("target_date", event.target.value)} />
            </label>
          </div>
          <label className="block text-sm font-medium">
            Documentation link
            <input
              className={field}
              value={draft.documentation_url || ""}
              onChange={(event) => set("documentation_url", event.target.value)}
              placeholder="How We Work doc, or the current location until that exists"
            />
          </label>
          {!directory && (
            <label className="block text-sm font-medium">
              Productive task list ID
              <input
                className={field}
                value={draft.productive_task_list_id || ""}
                onChange={(event) => set("productive_task_list_id", event.target.value)}
                placeholder="Stored ID, not the list name"
              />
            </label>
          )}
          {draft.breadth === "agency" && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.elt_confirmed}
                onChange={(event) => set("elt_confirmed", event.target.checked)}
              />
              ELT confirmed this at L10
            </label>
          )}
          <label className="block text-sm font-medium">
            Decline reason
            <textarea className={field} value={draft.decline_reason || ""} onChange={(event) => set("decline_reason", event.target.value)} />
          </label>
          <button type="button" onClick={() => save()} disabled={busy} className={btnBrand}>
            {busy ? "Saving…" : "Save details"}
          </button>
          {message && <p className="text-sm text-copper">{message}</p>}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-line bg-card p-5">
            <p className="text-sm font-medium">Status</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => changeStatus(status)}
                  className={`rounded-full px-3 py-1.5 text-xs ${
                    draft.status === status ? "bg-ink text-paper" : "border border-line bg-white"
                  }`}
                >
                  {STATUS_LABEL[status]}
                </button>
              ))}
            </div>
            {missing.length > 0 && draft.status !== "declined" && draft.status !== "parked" && (
              <p className="mt-3 text-sm text-muted">Before Active: {missing.join(", ")}.</p>
            )}
          </div>
          {draft.item_type === "fix" && (
            <button
              type="button"
              className="w-full rounded-2xl border border-line bg-card px-4 py-3 text-left text-sm"
              onClick={() => save({ item_type: "project", status: "proposed", breadth: "discipline" })}
            >
              This was submitted as the wrong type. Send it to {actingReviewer(people)?.name ?? "the COO"} for review as a project.
            </button>
          )}
          <div className="rounded-2xl border border-line bg-card p-5 text-sm leading-6">
            <p className="font-medium">Task list in {PRODUCTIVE_PROJECT}</p>
            <p className="mt-2 text-muted">Name the list exactly “{draft.title}”. Default tasks, assigned to the owner:</p>
            <ol className="mt-2 list-decimal pl-4 text-muted">
              {DEFAULT_TASKS.map((task) => (
                <li key={task}>{task}</li>
              ))}
            </ol>
            <p className="mt-3 text-muted">
              Productive is not connected, so nothing is created automatically and status will not flow back yet.
            </p>
          </div>
          <Link href="/how-we-work" className="block text-sm text-copper">
            Documentation standards live in How We Work.
          </Link>
        </aside>
      </div>
    </div>
  );
}
