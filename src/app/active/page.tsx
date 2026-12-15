"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { AdminTabs } from "@/components/admin-tabs";
import { Metrics } from "@/components/metrics";
import { useStore } from "@/components/store";
import { formatSeen, isSignedIn, personWork, roleName } from "@/lib/activity";
import { STATUS_LABEL } from "@/lib/types";
import type { WorkItem } from "@/lib/types";

type Filter = "all" | "online" | "working";

function Titles({ items }: { items: WorkItem[] }) {
  if (items.length === 0) return <p className="text-sm text-muted">None</p>;
  return (
    <ul className="space-y-1 text-sm">
      {items.map((item) => (
        <li key={item.id}>
          <span className="font-medium">{item.title}</span>
          <span className="text-muted"> · {STATUS_LABEL[item.status]}</span>
        </li>
      ))}
    </ul>
  );
}

export default function ActiveUsersPage() {
  const { people, roles, disciplines, items, refresh } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    void refresh();
    const refreshTimer = window.setInterval(() => void refresh(), 15_000);
    const clock = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.clearInterval(refreshTimer);
      window.clearInterval(clock);
    };
  }, [refresh]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return people
      .map((person) => {
        const work = personWork(person, items);
        const leads = disciplines.filter((discipline) => discipline.owner_id === person.id).map((discipline) => discipline.name);
        return {
          person,
          ...work,
          leads,
          online: isSignedIn(person.last_seen_at, now),
        };
      })
      .filter((row) => {
        if (filter === "online" && !row.online) return false;
        if (filter === "working" && row.toWork.length === 0) return false;
        if (!needle) return true;
        const haystack = [row.person.name, row.person.email, roleName(roles, row.person.role), ...row.leads]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(needle);
      })
      .sort((a, b) => Number(b.online) - Number(a.online) || a.person.name.localeCompare(b.person.name));
  }, [people, items, disciplines, roles, filter, query, now]);

  const signedIn = people.filter((person) => isSignedIn(person.last_seen_at, now)).length;
  const toWork = items.filter((item) => item.owner_id && !["shipped", "closed", "declined"].includes(item.status)).length;
  const completed = items.filter((item) => item.owner_id && ["shipped", "closed"].includes(item.status)).length;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Admin Hub</p>
        <h1 className="font-display text-4xl tracking-tight">Active users</h1>
        <span className="rule mt-3 block h-px w-16 bg-brand" />
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Signed in means the app is open, or was in the last two minutes. Submitted is what they asked for. To work on is
          assigned to them and still open. Completed is assigned work that shipped or closed.
        </p>
      </div>
      <AdminTabs />
      <Metrics
        figures={[
          { label: "Signed in", value: signedIn, note: "App open now" },
          { label: "People", value: people.length, note: `${items.length} requests in the portal` },
          { label: "To work on", value: toWork, note: "Assigned and still open" },
          { label: "Completed", value: completed, note: "Shipped or closed" },
        ]}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter people">
          {(
            [
              ["all", "Everyone"],
              ["online", "Signed in"],
              ["working", "Has work"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`rounded-full px-3.5 py-1.5 text-sm transition duration-300 ease-out ${
                filter === id ? "bg-ink text-paper" : "border border-line bg-card text-ink hover:border-ink/20"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="text-sm">
          Search
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, email, role"
            className="ml-2 rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-copper"
          />
        </label>
      </div>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card px-6 py-12 text-center text-sm text-muted">
          No one matches this view.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-line text-[11px] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Person</th>
                  <th className="px-3 py-3 font-medium">Role</th>
                  <th className="px-3 py-3 font-medium">Submitted</th>
                  <th className="px-3 py-3 font-medium">To work on</th>
                  <th className="px-3 py-3 font-medium">Completed</th>
                  <th className="px-5 py-3 font-medium">Last seen</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const open = openId === row.person.id;
                  return (
                    <Fragment key={row.person.id}>
                      <tr className="border-b border-line last:border-0">
                        <td className="px-5 py-3">
                          <button
                            type="button"
                            className="text-left"
                            aria-expanded={open}
                            onClick={() => setOpenId(open ? null : row.person.id)}
                          >
                            <span className="flex items-center gap-2 font-medium">
                              <span
                                className={`h-2 w-2 rounded-full ${row.online ? "bg-[#65A30D]" : "bg-[#A0A9A6]"}`}
                                aria-hidden
                              />
                              {row.person.name}
                              <span className="text-xs font-normal text-muted">{row.online ? "Signed in" : "Away"}</span>
                            </span>
                            <span className="mt-0.5 block pl-4 text-xs text-muted">
                              {row.person.email || "No account yet"}
                              {row.leads.length > 0 ? ` · ${row.leads.join(", ")}` : ""}
                            </span>
                          </button>
                        </td>
                        <td className="px-3 py-3 text-muted">{roleName(roles, row.person.role)}</td>
                        <td className="px-3 py-3 tabular-nums">{row.submitted.length}</td>
                        <td className="px-3 py-3 tabular-nums">{row.toWork.length}</td>
                        <td className="px-3 py-3 tabular-nums">{row.completed.length}</td>
                        <td className="px-5 py-3 text-muted">{formatSeen(row.person.last_seen_at, now)}</td>
                      </tr>
                      {open && (
                        <tr className="border-b border-line bg-paper last:border-0">
                          <td className="px-5 py-4" colSpan={6}>
                            <div className="grid gap-4 sm:grid-cols-3">
                              <div>
                                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Submitted</p>
                                <div className="mt-2">
                                  <Titles items={row.submitted} />
                                </div>
                              </div>
                              <div>
                                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">To work on</p>
                                <div className="mt-2">
                                  <Titles items={row.toWork} />
                                </div>
                              </div>
                              <div>
                                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Completed</p>
                                <div className="mt-2">
                                  <Titles items={row.completed} />
                                </div>
                                {row.declined.length > 0 && (
                                  <p className="mt-3 text-xs text-muted">
                                    {row.declined.length} declined {row.declined.length === 1 ? "request" : "requests"} assigned
                                    here, not counted as completed.
                                  </p>
                                )}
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
      )}
    </div>
  );
}
