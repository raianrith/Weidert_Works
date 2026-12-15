"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatWhen } from "@/lib/rules";
import { supabase } from "@/lib/supabase";
import { STATUS_LABEL, TYPE_LABEL } from "@/lib/types";
import { TYPE_STYLE } from "@/lib/type-style";
import { useStore } from "@/components/store";

const field =
  "mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-copper";

export default function DeleteRequestPage() {
  const { items, loading, disciplineName, personName, refresh } = useStore();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const headerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const ids = new Set(items.map((item) => item.id));
    setSelected((current) => {
      const next = new Set([...current].filter((id) => ids.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [items]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...items]
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .filter((item) => {
        if (!needle) return true;
        const haystack = [
          item.title,
          item.requester_name,
          disciplineName(item.discipline_id),
          personName(item.owner_id),
          STATUS_LABEL[item.status],
          TYPE_LABEL[item.item_type],
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(needle);
      });
  }, [items, query, disciplineName, personName]);

  const selectedItems = items.filter((item) => selected.has(item.id));
  const allVisible = visible.length > 0 && visible.every((item) => selected.has(item.id));
  const someVisible = visible.some((item) => selected.has(item.id));

  useEffect(() => {
    if (headerRef.current) headerRef.current.indeterminate = someVisible && !allVisible;
  }, [someVisible, allVisible]);

  function toggle(id: string) {
    setConfirming(false);
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleVisible() {
    setConfirming(false);
    setSelected((current) => {
      const next = new Set(current);
      if (allVisible) {
        for (const item of visible) next.delete(item.id);
      } else {
        for (const item of visible) next.add(item.id);
      }
      return next;
    });
  }

  async function removeSelected() {
    if (!supabase || selectedItems.length === 0) return;
    const ids = selectedItems.map((item) => item.id);
    setBusy(true);
    setError(null);
    setNotice(null);
    for (let index = 0; index < ids.length; index += 100) {
      const chunk = ids.slice(index, index + 100);
      const { error: deleteError } = await supabase.from("work_items").delete().in("id", chunk);
      if (deleteError) {
        setError(deleteError.message);
        setBusy(false);
        await refresh();
        return;
      }
    }
    setSelected(new Set());
    setConfirming(false);
    setNotice(`Deleted ${ids.length} ${ids.length === 1 ? "request" : "requests"}.`);
    await refresh();
    setBusy(false);
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Requests</p>
        <h1 className="font-display text-4xl tracking-tight">Delete request</h1>
        <span className="rule mt-3 block h-px w-16 bg-brand" />
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Anyone signed in can remove requests. Select one or many, then delete them. This cannot be undone.
        </p>
      </div>

      <label className="block max-w-md text-sm font-medium">
        Search
        <input
          className={field}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Title, person, discipline, or status"
        />
      </label>

      {notice && <p className="text-sm text-moss">{notice}</p>}
      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{error}</p>}

      {selectedItems.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
          {confirming ? (
            <div className="min-w-0">
              <p className="text-sm font-medium text-rose-950">
                Delete {selectedItems.length} {selectedItems.length === 1 ? "request" : "requests"}?
              </p>
              <p className="mt-1 text-sm text-rose-900">
                {selectedItems
                  .slice(0, 4)
                  .map((item) => item.title)
                  .join(", ")}
                {selectedItems.length > 4 ? `, and ${selectedItems.length - 4} more` : ""}. This removes them for
                everyone.
              </p>
            </div>
          ) : (
            <p className="text-sm text-rose-950">
              {selectedItems.length} {selectedItems.length === 1 ? "request" : "requests"} selected
            </p>
          )}
          <div className="flex gap-2">
            {confirming ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void removeSelected()}
                  className="rounded-lg bg-rose-800 px-4 py-2 text-sm font-medium text-white transition duration-200 hover:bg-rose-900 disabled:opacity-60"
                >
                  {busy ? "Deleting…" : "Delete"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirming(false)}
                  className="rounded-lg border border-line bg-card px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="rounded-lg bg-rose-800 px-4 py-2 text-sm font-medium text-white transition duration-200 hover:bg-rose-900"
              >
                Delete selected
              </button>
            )}
          </div>
        </div>
      )}

      {loading && items.length === 0 ? (
        <p className="text-sm text-muted">Loading requests…</p>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card px-6 py-12 text-center text-sm text-muted">
          {items.length === 0 ? "No requests to delete." : "No requests match that search."}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line text-[11px] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="w-12 px-4 py-3 font-medium">
                    <input
                      ref={headerRef}
                      type="checkbox"
                      checked={allVisible}
                      onChange={toggleVisible}
                      aria-label="Select all visible requests"
                      className="h-4 w-4 accent-ink"
                    />
                  </th>
                  <th className="px-3 py-3 font-medium">Work</th>
                  <th className="px-3 py-3 font-medium">Discipline</th>
                  <th className="px-3 py-3 font-medium">Owner</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Opened</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => {
                  const tone = TYPE_STYLE[item.item_type];
                  const checked = selected.has(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={`border-b border-line border-l-[3px] last:border-b-0 ${checked ? "bg-paper" : ""}`}
                      style={{ borderLeftColor: tone.hex }}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(item.id)}
                          aria-label={`Select ${item.title}`}
                          className="h-4 w-4 accent-ink"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <span className="block font-medium">{item.title}</span>
                        <span className="text-xs text-muted">
                          <span className={`font-medium ${tone.label}`}>{TYPE_LABEL[item.item_type]}</span>
                          {" · "}
                          {item.requester_name}
                        </span>
                      </td>
                      <td className="px-3 py-3">{disciplineName(item.discipline_id)}</td>
                      <td className="px-3 py-3">{personName(item.owner_id)}</td>
                      <td className="px-3 py-3">{STATUS_LABEL[item.status]}</td>
                      <td className="px-5 py-3 text-muted">{formatWhen(item.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
