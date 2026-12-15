"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Flag, GripVertical, Hammer, Mountain } from "lucide-react";
import { assignWorkOwner } from "@/lib/assign";
import { compareWork, formatDay, formatWhen, moveWork, ownsItemDiscipline, statusBlockReason } from "@/lib/rules";
import { supabase } from "@/lib/supabase";
import { STATUS_LABEL, STATUSES, TYPE_LABEL, type Status, type WorkItem } from "@/lib/types";
import { btnBrand, TYPE_STYLE } from "@/lib/type-style";
import { OwnerSelect } from "./owner-select";
import { SelectMenu } from "./select-menu";
import { useStore } from "./store";
import { WorkDialog } from "./work-dialog";

const icons = {
  fix: Hammer,
  project: Flag,
  rock: Mountain,
};

const tones: Record<WorkItem["status"], string> = {
  proposed: "bg-[#F6E7D8] text-[#6B3E1E]",
  approved: "bg-[#E4EEEA] text-[#145244]",
  parked: "bg-[#ECEEE9] text-[#41524D]",
  declined: "bg-rose-100 text-rose-950",
  active: "bg-[#FFE4D2] text-[#9A3E00]",
  shipped: "bg-[#E7F3D8] text-[#3F6212]",
  closed: "bg-[#EEF0EF] text-[#5C6763]",
};

const dots: Record<WorkItem["status"], string> = {
  proposed: "bg-bronze",
  approved: "bg-moss",
  parked: "bg-[#8E9894]",
  declined: "bg-rose-700",
  active: "bg-brand",
  shipped: "bg-[#65A30D]",
  closed: "bg-[#A0A9A6]",
};

const declinePrompt = "Record why this was declined.";

export function WorkTable({
  items,
  empty,
  expandable = false,
  onReorder,
}: {
  items: WorkItem[];
  empty: string;
  expandable?: boolean;
  onReorder?: (ordered: WorkItem[]) => Promise<void> | void;
}) {
  const { people, personName, disciplineName, refresh, actor, disciplines } = useStore();
  const [openId, setOpenId] = useState<string | null>(null);
  const [formId, setFormId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<WorkItem[] | null>(null);
  const sorted = useMemo(() => [...items].sort(compareWork), [items]);
  const rows = draft ?? sorted;
  const canReorder = Boolean(onReorder) && sorted.length > 1;
  const tableRef = useRef<HTMLTableElement>(null);
  const draftRef = useRef<WorkItem[] | null>(null);
  const dragId = useRef<string | null>(null);
  const pending = useRef<{ id: string; y: number; pointerId: number; row: HTMLTableRowElement } | null>(null);
  const suppressClick = useRef(false);
  const onReorderRef = useRef(onReorder);
  const sortedRef = useRef(sorted);
  onReorderRef.current = onReorder;
  sortedRef.current = sorted;

  useEffect(() => {
    if (dragId.current) return;
    draftRef.current = null;
    setDraft(null);
  }, [items]);

  useEffect(() => {
    if (!draggingId) return;
    const previousCursor = document.body.style.cursor;
    const previousSelect = document.body.style.userSelect;
    document.body.style.cursor = "grabbing";
    document.body.style.userSelect = "none";
    return () => {
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousSelect;
    };
  }, [draggingId]);

  function armDrag(event: React.PointerEvent<HTMLTableRowElement>, id: string) {
    if (!canReorder || event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("select, textarea, input, a, label")) return;
    pending.current = { id, y: event.clientY, pointerId: event.pointerId, row: event.currentTarget };
  }

  function moveDrag(event: React.PointerEvent<HTMLTableRowElement>) {
    const armed = pending.current;
    const table = tableRef.current;
    if (!armed || !table) return;
    if (!dragId.current) {
      if (Math.abs(event.clientY - armed.y) < 5) return;
      try {
        armed.row.setPointerCapture(armed.pointerId);
      } catch {
        // Pointer capture is unavailable for this event. Later moves still reorder the row.
      }
      dragId.current = armed.id;
      suppressClick.current = true;
      setDraggingId(armed.id);
      setOpenId(null);
    }
    const nodes = [...table.querySelectorAll<HTMLElement>("[data-row-id]")];
    const ids = nodes.map((node) => node.dataset.rowId || "");
    const from = ids.indexOf(dragId.current || "");
    if (from < 0) return;
    let hover = from;
    for (let index = 0; index < nodes.length; index += 1) {
      const rect = nodes[index].getBoundingClientRect();
      if (event.clientY >= rect.top && event.clientY <= rect.bottom) {
        hover = index;
        break;
      }
    }
    if (hover === from) return;
    const hoverRect = nodes[hover].getBoundingClientRect();
    const mid = hoverRect.top + hoverRect.height / 2;
    if (hover > from && event.clientY < mid) return;
    if (hover < from && event.clientY > mid) return;
    const byId = new Map((draftRef.current ?? sortedRef.current).map((item) => [item.id, item]));
    const current = ids.map((itemId) => byId.get(itemId)).filter((item): item is WorkItem => Boolean(item));
    const next = moveWork(current, from, hover);
    if (next === current) return;
    draftRef.current = next;
    setDraft(next);
  }

  function endDrag() {
    const id = dragId.current;
    pending.current = null;
    dragId.current = null;
    if (!id) return;
    setDraggingId(null);
    const next = draftRef.current;
    const previous = sortedRef.current;
    const changed = Boolean(next && next.some((item, index) => item.id !== previous[index]?.id));
    if (suppressClick.current) {
      requestAnimationFrame(() => {
        suppressClick.current = false;
      });
    }
    if (!changed || !next) {
      draftRef.current = null;
      setDraft(null);
      return;
    }
    const save = onReorderRef.current;
    if (!save) return;
    void Promise.resolve(save(next)).catch(() => {
      draftRef.current = null;
      setDraft(null);
    });
  }

  function nudgeWithKeyboard(id: string, direction: -1 | 1) {
    const list = draftRef.current ?? sortedRef.current;
    const from = list.findIndex((item) => item.id === id);
    const next = moveWork(list, from, from + direction);
    if (next === list) return;
    draftRef.current = next;
    setDraft(next);
    const save = onReorderRef.current;
    if (!save) return;
    void Promise.resolve(save(next)).catch(() => {
      draftRef.current = null;
      setDraft(null);
    });
  }

  function toggle(id: string) {
    setOpenId((current) => (current === id ? null : id));
  }

  async function changeStatus(item: WorkItem, status: Status) {
    if (status === item.status) return;
    const blocked = statusBlockReason(item, status);
    if (blocked) {
      setOpenId(item.id);
      setNotes((current) => ({ ...current, [item.id]: blocked }));
      setBanner(null);
      return;
    }
    if (!supabase) return;
    setSaving(item.id);
    const { error } = await supabase.from("work_items").update({ status }).eq("id", item.id);
    setSaving(null);
    if (error) {
      setOpenId(item.id);
      setNotes((current) => ({ ...current, [item.id]: error.message }));
      return;
    }
    setNotes((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
    setBanner(`${item.title} is now ${STATUS_LABEL[status]}.`);
    await refresh();
  }

  async function decline(item: WorkItem) {
    const reason = (reasons[item.id] ?? "").trim();
    if (!reason) {
      setNotes((current) => ({ ...current, [item.id]: declinePrompt }));
      return;
    }
    if (!supabase) return;
    setSaving(item.id);
    const { error } = await supabase
      .from("work_items")
      .update({ status: "declined", decline_reason: reason })
      .eq("id", item.id);
    setSaving(null);
    if (error) {
      setNotes((current) => ({ ...current, [item.id]: error.message }));
      return;
    }
    setNotes((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
    setBanner(`${item.title} is now ${STATUS_LABEL.declined}.`);
    await refresh();
  }

  async function changeOwner(item: WorkItem, ownerId: string | null) {
    if ((item.owner_id || null) === ownerId) return;
    setSaving(item.id);
    setBanner(null);
    try {
      await assignWorkOwner(item.id, ownerId);
      const name = personName(ownerId);
      setBanner(ownerId ? `${item.title} is now with ${name}.` : `${item.title} is unassigned.`);
      await refresh();
    } catch (caught) {
      setBanner(caught instanceof Error ? caught.message : "Could not change the owner.");
    } finally {
      setSaving(null);
    }
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-card px-6 py-12 text-center text-sm text-muted">
        {empty}
      </div>
    );
  }

  return (
    <>
      {banner && (
        <p className="mb-2 text-sm text-copper" role="status">
          {banner}
        </p>
      )}
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
        <div className="overflow-x-auto">
          <table ref={tableRef} className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-[11px] uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className={`py-3 font-medium ${canReorder ? "pl-9 pr-5" : "px-5"}`}>Work</th>
                <th className="px-3 py-3 font-medium">Discipline</th>
                <th className="px-3 py-3 font-medium">Owner</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Opened</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item, index) => {
                const Icon = icons[item.item_type];
                const tone = TYPE_STYLE[item.item_type];
                const ownerPerson = people.find((person) => person.id === item.owner_id);
                const owner = personName(item.owner_id);
                const open = expandable && openId === item.id;
                const note = notes[item.id];
                const mark = (
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition duration-300 ease-out group-hover:scale-105 ${tone.icon}`}>
                    <Icon size={16} />
                  </span>
                );
                const title = (
                  <span className="min-w-0">
                    <span className="block font-medium">{item.title}</span>
                    <span className="text-xs text-muted">
                      <span className={`font-medium ${tone.label}`}>{TYPE_LABEL[item.item_type]}</span>
                      {item.item_type === "project" && item.breadth === "agency" ? " · agency-wide" : ""}
                      {" · "}
                      {item.requester_name}
                    </span>
                  </span>
                );
                return (
                  <Fragment key={item.id}>
                    <tr
                      data-row-id={item.id}
                      style={{ animationDelay: `${Math.min(index, 8) * 45}ms`, borderLeftColor: tone.hex }}
                      className={`row-enter border-l-[3px] transition-colors duration-200 hover:bg-paper ${open ? tone.wash : ""} ${
                        expandable && !draggingId ? "cursor-pointer" : "border-b border-line last:border-0"
                      } ${draggingId === item.id ? "relative z-10 bg-card" : ""}`}
                      onPointerDown={(event) => armDrag(event, item.id)}
                      onPointerMove={moveDrag}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                      onClick={
                        expandable
                          ? (event) => {
                              if (suppressClick.current) {
                                suppressClick.current = false;
                                return;
                              }
                              const target = event.target as HTMLElement;
                              if (target.closest("select, button, textarea, a, input, label")) return;
                              toggle(item.id);
                            }
                          : undefined
                      }
                    >
                      <td className={canReorder ? "py-3 pl-2 pr-5" : "px-5 py-3"}>
                        <div className="flex items-center gap-1">
                          {canReorder && (
                            <button
                              type="button"
                              aria-label={`Drag to reorder ${item.title}`}
                              className={`grid h-9 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted hover:bg-paper hover:text-ink active:cursor-grabbing ${
                                draggingId === item.id ? "cursor-grabbing text-ink" : ""
                              }`}
                              onKeyDown={(event) => {
                                if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                                event.preventDefault();
                                nudgeWithKeyboard(item.id, event.key === "ArrowUp" ? -1 : 1);
                              }}
                            >
                              <GripVertical size={16} />
                            </button>
                          )}
                          {expandable ? (
                            <button
                              type="button"
                              className="group flex min-w-0 flex-1 items-center gap-3 text-left"
                              aria-expanded={open}
                              onClick={() => {
                                if (suppressClick.current) {
                                  suppressClick.current = false;
                                  return;
                                }
                                toggle(item.id);
                              }}
                            >
                              {mark}
                              {title}
                              <ChevronDown
                                size={16}
                                className={`ml-auto shrink-0 text-muted transition duration-300 ease-out ${open ? `rotate-180 ${tone.label}` : ""}`}
                              />
                            </button>
                          ) : (
                            <Link href={`/work/${item.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                              {mark}
                              {title}
                            </Link>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">{disciplineName(item.discipline_id)}</td>
                      <td className="px-3 py-3" onPointerDown={(event) => event.stopPropagation()}>
                        {ownsItemDiscipline(actor?.id, item.discipline_id, disciplines) ? (
                          <OwnerSelect
                            item={item}
                            people={people}
                            disabled={saving === item.id}
                            onChange={(ownerId) => changeOwner(item, ownerId)}
                            className="max-w-44"
                          />
                        ) : (
                          <>
                            {owner}
                            {ownerPerson && !ownerPerson.active ? " · inactive" : ""}
                          </>
                        )}
                      </td>
                      <td className="px-3 py-3" onPointerDown={(event) => event.stopPropagation()}>
                        {expandable ? (
                          <SelectMenu
                            ariaLabel={`Status for ${item.title}`}
                            variant="pill"
                            buttonClassName={tones[item.status]}
                            value={item.status}
                            disabled={saving === item.id}
                            onChange={(value) => changeStatus(item, value as Status)}
                            options={STATUSES.map((status) => ({
                              value: status,
                              label: STATUS_LABEL[status],
                              swatch: dots[status],
                            }))}
                          />
                        ) : (
                          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tones[item.status]}`}>
                            {STATUS_LABEL[item.status]}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-muted">{formatWhen(item.created_at)}</td>
                    </tr>
                    {expandable && !draggingId && (
                      <tr className="border-b border-line last:border-0">
                        <td colSpan={5} className="p-0">
                          <div
                            className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
                              open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                            }`}
                          >
                            <div className="min-h-0 overflow-hidden" inert={open ? undefined : true}>
                              <div className={`${tone.wash} px-5 pb-5 pt-1`}>
                                <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                                  <div className="sm:col-span-2">
                                    <Detail label="Description" value={item.description || "No description yet."} />
                                  </div>
                                  <Detail label="Problem" value={item.problem} />
                                  <Detail label="Scope" value={item.scope} />
                                  <Detail label="Definition of done" value={item.definition_of_done} />
                                  <Detail label="Success measure" value={item.success_measure} />
                                  <Detail label="Who is affected" value={item.affected} />
                                  <Detail label="Review date" value={formatDay(item.review_date)} />
                                  <Detail label="Target date" value={formatDay(item.target_date)} />
                                  <Detail
                                    label="Estimated hours"
                                    value={
                                      item.estimated_hours === null || item.estimated_hours === undefined
                                        ? null
                                        : String(item.estimated_hours)
                                    }
                                  />
                                  <Detail label="Productive task list ID" value={item.productive_task_list_id} />
                                  {item.documentation_url?.trim() && (
                                    <div className="sm:col-span-2">
                                      <Detail label="Documentation" value={item.documentation_url} href />
                                    </div>
                                  )}
                                  {item.attachment_url?.trim() && (
                                    <div className="sm:col-span-2">
                                      <Detail label="Link" value={item.attachment_url} href />
                                    </div>
                                  )}
                                  {item.breadth === "agency" && (
                                    <Detail label="ELT at L10" value={item.elt_confirmed ? "Confirmed" : "Not confirmed"} />
                                  )}
                                  {item.decline_reason?.trim() && <Detail label="Decline reason" value={item.decline_reason} />}
                                </dl>
                                {note === declinePrompt && (
                                  <label className="mt-4 block max-w-xl text-sm font-medium">
                                    Why was this declined?
                                    <textarea
                                      className="mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-copper"
                                      value={reasons[item.id] ?? ""}
                                      onChange={(event) =>
                                        setReasons((current) => ({ ...current, [item.id]: event.target.value }))
                                      }
                                    />
                                  </label>
                                )}
                                <div className="mt-5 flex flex-wrap items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={() => setFormId(item.id)}
                                    className={
                                      note === declinePrompt
                                        ? "rounded-lg border border-line bg-card px-4 py-2 text-sm text-ink transition duration-300 ease-out hover:border-brand/40"
                                        : btnBrand
                                    }
                                  >
                                    Open form
                                  </button>
                                  {note === declinePrompt && (
                                    <button
                                      type="button"
                                      onClick={() => decline(item)}
                                      disabled={saving === item.id}
                                      className="rounded-lg bg-ink px-4 py-2 text-sm text-paper disabled:opacity-60"
                                    >
                                      {saving === item.id ? "Saving…" : "Decline"}
                                    </button>
                                  )}
                                  {note && <p className="text-sm text-copper">{note}</p>}
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {expandable && formId && <WorkDialog id={formId} onClose={() => setFormId(null)} />}
    </>
  );
}

function Detail({
  label,
  value,
  href = false,
}: {
  label: string;
  value: string | null | undefined;
  href?: boolean;
}) {
  const text = value?.trim() ? value : null;
  if (!text) return null;
  const link = Boolean(href && /^https?:\/\//.test(text));
  return (
    <div>
      <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap text-sm leading-6">
        {link ? (
          <a href={text!} target="_blank" rel="noreferrer" className="text-copper underline decoration-copper/30 underline-offset-2">
            {text}
          </a>
        ) : (
          text
        )}
      </dd>
    </div>
  );
}
