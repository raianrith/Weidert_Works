"use client";

import { GripVertical } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { assignWorkOwner } from "@/lib/assign";
import { compareWork, ownsItemDiscipline, statusBlockReason } from "@/lib/rules";
import { supabase } from "@/lib/supabase";
import { STATUS_LABEL, TYPE_LABEL, type Discipline, type Status, type WorkItem } from "@/lib/types";
import { TYPE_STYLE } from "@/lib/type-style";
import { OwnerSelect } from "./owner-select";
import { useStore } from "./store";

const GROUPS: { id: string; label: string; hint: string; statuses: Status[] }[] = [
  {
    id: "review",
    label: "Review",
    hint: "Proposed is the review queue. Approved is a yes that is not scheduled.",
    statuses: ["proposed", "parked", "approved", "declined"],
  },
  {
    id: "motion",
    label: "In motion",
    hint: "Active means the charter and the Productive task list ID are both in place.",
    statuses: ["active", "shipped", "closed"],
  },
];

const STATUSES = GROUPS.flatMap((group) => group.statuses);

type DragGhost = {
  id: string;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
};

function columnUnder(x: number, y: number): Status | null {
  for (const hit of document.elementsFromPoint(x, y)) {
    const status = hit.closest("[data-status]")?.getAttribute("data-status");
    if (status && STATUSES.includes(status as Status)) return status as Status;
  }
  return null;
}

function dropBlock(
  item: WorkItem,
  status: Status,
  disciplines: Pick<Discipline, "id" | "slug" | "name">[],
): string | null {
  if (item.status === status) return null;
  if (status === "declined" && !item.decline_reason?.trim()) return null;
  return statusBlockReason(item, status, disciplines);
}

export function StatusBoard({ items }: { items: WorkItem[] }) {
  const router = useRouter();
  const { personName, disciplineName, refresh, actor, disciplines, people } = useStore();
  const [pending, setPending] = useState<Record<string, Partial<WorkItem>>>({});
  const [drag, setDrag] = useState<DragGhost | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [decline, setDecline] = useState<{ item: WorkItem; reason: string } | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const draggingId = useRef<string | null>(null);
  const skipClick = useRef(false);
  const ghostRef = useRef<HTMLDivElement>(null);
  const point = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 });

  const visible = items.map((item) => (pending[item.id] ? { ...item, ...pending[item.id] } : item));
  const dragging = drag ? visible.find((item) => item.id === drag.id) : undefined;

  useEffect(() => {
    setPending((current) => {
      const ids = Object.keys(current);
      if (!ids.length) return current;
      const next = { ...current };
      let changed = false;
      for (const id of ids) {
        const item = items.find((row) => row.id === id);
        const patch = current[id];
        const caughtUp =
          !item ||
          (item.status === patch.status &&
            (patch.decline_reason === undefined || item.decline_reason === patch.decline_reason));
        if (caughtUp) {
          delete next[id];
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }, [items]);

  async function commit(item: WorkItem, status: Status, extra?: Partial<WorkItem>) {
    const next = { ...item, ...extra, status };
    const blocked = statusBlockReason(next, status, disciplines);
    if (blocked) {
      setNotice(blocked);
      return;
    }
    if (!supabase) return;
    setNotice(null);
    setPending((current) => ({ ...current, [item.id]: { status, ...extra } }));
    const { error } = await supabase
      .from("work_items")
      .update({
        status,
        ...(extra?.decline_reason !== undefined ? { decline_reason: extra.decline_reason } : {}),
      })
      .eq("id", item.id);
    if (error) {
      setPending((current) => {
        const nextPending = { ...current };
        delete nextPending[item.id];
        return nextPending;
      });
      setNotice(error.message);
      return;
    }
    await refresh();
  }

  async function changeOwner(item: WorkItem, ownerId: string | null) {
    if ((item.owner_id || null) === ownerId) return;
    setAssigningId(item.id);
    setNotice(null);
    try {
      await assignWorkOwner(item.id, ownerId);
      await refresh();
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "Could not change the owner.");
    } finally {
      setAssigningId(null);
    }
  }

  function place(item: WorkItem, status: Status) {
    if (item.status === status) return;
    if (status === "declined" && !item.decline_reason?.trim()) {
      setDecline({ item, reason: "" });
      setNotice(null);
      return;
    }
    const blocked = dropBlock(item, status, disciplines);
    if (blocked) {
      setNotice(blocked);
      return;
    }
    void commit(item, status);
  }

  function placeGhost(x: number, y: number) {
    const node = ghostRef.current;
    if (!node) return;
    node.style.left = `${x - point.current.offsetX}px`;
    node.style.top = `${y - point.current.offsetY}px`;
  }

  function onDragStart(event: React.DragEvent<HTMLElement>, item: WorkItem) {
    const rect = event.currentTarget.getBoundingClientRect();
    event.dataTransfer.setData("text/plain", item.id);
    event.dataTransfer.effectAllowed = "move";
    const blank = new Image();
    blank.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    event.dataTransfer.setDragImage(blank, 0, 0);
    draggingId.current = item.id;
    skipClick.current = true;
    point.current = {
      x: event.clientX,
      y: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };
    setDrag({
      id: item.id,
      x: event.clientX,
      y: event.clientY,
      offsetX: point.current.offsetX,
      offsetY: point.current.offsetY,
      width: rect.width,
    });
  }

  function onDragEnd() {
    draggingId.current = null;
    setDrag(null);
    setOver(null);
    window.setTimeout(() => {
      skipClick.current = false;
    }, 0);
  }

  function onBoardDragOver(event: React.DragEvent<HTMLElement>) {
    if (!draggingId.current) return;
    event.preventDefault();
    point.current.x = event.clientX;
    point.current.y = event.clientY;
    placeGhost(event.clientX, event.clientY);
    const next = columnUnder(event.clientX, event.clientY);
    setOver((current) => (current === next ? current : next));
  }

  function onColumnDrop(event: React.DragEvent<HTMLElement>, status: Status) {
    event.preventDefault();
    const id = draggingId.current || event.dataTransfer.getData("text/plain");
    const item = visible.find((row) => row.id === id);
    setDrag(null);
    setOver(null);
    draggingId.current = null;
    if (item) place(item, status);
  }

  const ghost = drag ? visible.find((item) => item.id === drag.id) : undefined;

  return (
    <div className="space-y-6" onDragOver={onBoardDragOver}>
      {notice && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-950" role="status">
          {notice}
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-2.5 md:grid-cols-4">
      {GROUPS.map((group, groupIndex) => (
        <div key={group.id} className="contents">
          <div className={`px-1 md:col-span-4 ${groupIndex === 0 ? "" : "mt-5"}`}>
            <h2 className="font-display text-2xl tracking-tight">{group.label}</h2>
            <p className="mt-1 text-sm text-muted">{group.hint}</p>
          </div>
            {group.statuses.map((status, columnIndex) => {
              const column = visible.filter((item) => item.status === status).sort(compareWork);
              const block = dragging ? dropBlock(dragging, status, disciplines) : null;
              const isOver = over === status && dragging?.status !== status;
              const openToDrop = Boolean(dragging && dragging.status !== status && !block);
              return (
                <div
                  key={status}
                  data-status={status}
                  onDragOver={onBoardDragOver}
                  onDrop={(event) => onColumnDrop(event, status)}
                  className={`row-enter flex min-h-36 flex-col rounded-2xl border p-2 transition duration-200 ease-out ${
                    isOver && block
                      ? "border-rose-300 bg-rose-50"
                      : isOver
                        ? "border-brand/50 bg-[#FFF1E6]"
                        : openToDrop
                          ? "border-brand/25 bg-[#FFF8F3]"
                          : "border-line bg-[#F3F6F5]"
                  }`}
                  style={{ animationDelay: `${(groupIndex * 4 + columnIndex) * 40}ms` }}
                >
                  <header className="mb-2 flex items-center justify-between px-1.5 pt-1">
                    <h3 className="text-sm font-medium">{STATUS_LABEL[status]}</h3>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] tabular-nums text-muted">
                      {column.length}
                    </span>
                  </header>
                  <div className="flex flex-1 flex-col gap-2">
                    {status === "declined" && decline && (
                      <form
                        className="rounded-xl border border-copper/30 bg-card p-3 shadow-card"
                        onSubmit={(event) => {
                          event.preventDefault();
                          const reason = decline.reason.trim();
                          if (!reason) return;
                          const item = decline.item;
                          setDecline(null);
                          void commit(item, "declined", { decline_reason: reason });
                        }}
                      >
                        <p className="text-xs font-medium leading-snug">Why decline “{decline.item.title}”?</p>
                        <textarea
                          autoFocus
                          required
                          rows={3}
                          value={decline.reason}
                          onChange={(event) => setDecline({ ...decline, reason: event.target.value })}
                          className="mt-2 w-full resize-none rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus:border-copper"
                        />
                        <div className="mt-2 flex gap-2">
                          <button type="submit" className="rounded-lg bg-ink px-3 py-1.5 text-xs text-paper">
                            Decline
                          </button>
                          <button
                            type="button"
                            onClick={() => setDecline(null)}
                            className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                    {column.map((item) => {
                      const tone = TYPE_STYLE[item.item_type];
                      return (
                      <article
                        key={item.id}
                        draggable
                        aria-grabbed={drag?.id === item.id}
                        onDragStart={(event) => {
                          if ((event.target as HTMLElement).closest("select, button")) {
                            event.preventDefault();
                            return;
                          }
                          onDragStart(event, item);
                        }}
                        onDragEnd={onDragEnd}
                        onClick={(event) => {
                          if ((event.target as HTMLElement).closest("select, button")) return;
                          if (skipClick.current) return;
                          if (event.metaKey || event.ctrlKey) window.open(`/work/${item.id}`, "_blank", "noopener");
                          else router.push(`/work/${item.id}`);
                        }}
                        className={`cursor-grab select-none rounded-xl border border-l-[3px] border-line bg-card p-3 shadow-card transition duration-200 ease-out active:cursor-grabbing ${
                          drag ? "" : "hover:-translate-y-0.5"
                        } ${drag?.id === item.id ? "opacity-40" : ""}`}
                        style={{ borderLeftColor: tone.hex }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ${tone.chip}`}>
                            {TYPE_LABEL[item.item_type]}
                            {item.item_type === "rock" ? " · First" : ""}
                          </p>
                          <GripVertical size={14} className="mt-0.5 shrink-0 text-muted/50" aria-hidden />
                        </div>
                        <button
                          type="button"
                          className="mt-1 text-left text-sm font-medium leading-snug outline-none focus-visible:ring-2 focus-visible:ring-copper/50"
                          onClick={(event) => {
                            event.stopPropagation();
                            if (event.metaKey || event.ctrlKey) window.open(`/work/${item.id}`, "_blank", "noopener");
                            else router.push(`/work/${item.id}`);
                          }}
                        >
                          {item.title}
                        </button>
                        <p className="mt-2 truncate text-xs text-muted">{disciplineName(item.discipline_id)}</p>
                        {ownsItemDiscipline(actor?.id, item.discipline_id, disciplines) ? (
                          <OwnerSelect
                            item={item}
                            people={people}
                            disabled={assigningId === item.id}
                            onChange={(ownerId) => changeOwner(item, ownerId)}
                            className="mt-2 w-full"
                          />
                        ) : (
                          <p className="mt-1 truncate text-xs text-muted">{personName(item.owner_id)}</p>
                        )}
                      </article>
                      );
                    })}
                    {column.length === 0 && !(status === "declined" && decline) && (
                      <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line px-3 py-6 text-center text-xs text-muted">
                        {isOver && !block ? "Drop here" : "Nothing here"}
                      </div>
                    )}
                    {isOver && block && <p className="px-1.5 text-[11px] leading-snug text-rose-900">{block}</p>}
                  </div>
                </div>
              );
            })}
        </div>
      ))}
      </div>
      {drag &&
        ghost &&
        createPortal(
          <div
            ref={ghostRef}
            className="pointer-events-none fixed z-[80] rounded-xl border border-l-[3px] border-line bg-card p-3 shadow-[0_18px_40px_rgba(17,39,33,0.18)]"
            style={{
              width: drag.width,
              left: point.current.x - point.current.offsetX,
              top: point.current.y - point.current.offsetY,
              borderLeftColor: TYPE_STYLE[ghost.item_type].hex,
            }}
          >
            <p className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ${TYPE_STYLE[ghost.item_type].chip}`}>
              {TYPE_LABEL[ghost.item_type]}
              {ghost.item_type === "rock" ? " · First" : ""}
            </p>
            <p className="mt-1 text-sm font-medium leading-snug">{ghost.title}</p>
            <p className="mt-2 truncate text-xs text-muted">
              {disciplineName(ghost.discipline_id)} · {personName(ghost.owner_id)}
            </p>
          </div>,
          document.body,
        )}
    </div>
  );
}
