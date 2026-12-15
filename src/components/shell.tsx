"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  BookOpen,
  Building2,
  ClipboardList,
  Columns3,
  Inbox,
  Shield,
  LayoutDashboard,
  Menu,
  Plus,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { actingReviewer } from "@/lib/review";
import { btnBrand } from "@/lib/type-style";
import { useAuth } from "./auth-gate";
import { useStore } from "./store";

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { actor, disciplines, people, items } = useStore();
  const ownsDiscipline = disciplines.some((discipline) => discipline.owner_id === actor?.id);
  const reviewer = actingReviewer(people);
  const isReviewer = Boolean(actor && (actor.role === "coo" || actor.id === reviewer?.id));
  const awaiting = items.filter((item) => item.status === "proposed").length;
  const groups = [
    {
      label: "On the Business",
      items: [
        { href: "/", label: ownsDiscipline ? "Home" : "Overview", icon: LayoutDashboard },
        ...(isReviewer
          ? [{ href: "/review", label: "Awaiting Review", icon: Inbox, count: awaiting }]
          : []),
        ...(ownsDiscipline ? [{ href: "/overview", label: "Agency", icon: Building2 }] : []),
        { href: "/board", label: "By status", icon: Columns3 },
        { href: "/queue", label: "By discipline", icon: ClipboardList },
        { href: "/mine", label: "My requests", icon: UserRound },
        { href: "/new", label: "New request", icon: Plus },
        { href: "/delete", label: "Delete request", icon: Trash2 },
      ],
    },
    {
      label: "How We Work",
      items: [{ href: "/how-we-work", label: "Documentation", icon: BookOpen, soon: true }],
    },
  ];
  const admin = {
    label: "Admin Hub",
    items: [
      { href: "/people", label: "People & disciplines", icon: Users },
      { href: "/active", label: "Active users", icon: Activity },
      { href: "/roles", label: "Roles", icon: Shield },
    ],
  };
  const { email, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const displayName = actor?.name || "Account";
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "W";

  function renderGroup(group: (typeof groups)[number] | typeof admin) {
    return (
      <div key={group.label}>
        <p className="px-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white/45">{group.label}</p>
        <div className="mt-2 space-y-1">
          {group.items.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition duration-300 ease-out ${
                  active ? "bg-brand text-white shadow-[0_8px_18px_rgba(255,103,0,0.28)]" : "text-paper/85 hover:translate-x-0.5 hover:bg-white/10"
                }`}
              >
                <Icon size={16} />
                <span className="min-w-0 flex-1">{item.label}</span>
                {"count" in item && (
                  <span className={`tabular-nums text-xs ${active ? "text-white/75" : "text-white/50"}`}>{item.count}</span>
                )}
                {"soon" in item && item.soon && (
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.08em] ${
                      active ? "bg-white/20 text-white" : "bg-brand text-white"
                    }`}
                  >
                    Coming soon
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  const nav = (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-5 pt-5">
        <Link href="/" className="group flex items-center gap-3 rounded-2xl px-1.5 py-1.5 transition duration-300 hover:bg-white/[0.05]">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/[0.07] ring-1 ring-white/10 transition duration-300 group-hover:ring-brand/50">
            <img src="/weidert-mark.svg" alt="" className="h-7 w-7" />
          </span>
          <span className="min-w-0">
            <span className="block whitespace-nowrap font-display text-xl leading-none tracking-tight text-paper">
              Weidert Works
            </span>
            <span className="mt-1.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-white/45">
              Intranet
            </span>
          </span>
        </Link>
        <div className="mx-1.5 mt-4 h-px bg-gradient-to-r from-white/15 via-white/10 to-transparent" />
      </div>
      <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3">
        <div className="space-y-6">{groups.map(renderGroup)}</div>
        <div className="mb-8 mt-auto pt-10">{renderGroup(admin)}</div>
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="rounded-xl bg-white/[0.06] px-3 py-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-medium tracking-wide text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-paper">{displayName}</p>
              <p className="truncate text-xs text-white/55">{email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
            className="mt-3 w-full rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/75 transition duration-200 hover:bg-white/10 hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen bg-ink lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-ink/50" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-[280px] bg-ink shadow-card">{nav}</aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="flex items-center justify-between border-b border-line px-4 py-3 lg:hidden">
          <button
            className="rounded-lg border border-line bg-card p-2"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
          <p className="flex items-center gap-2 font-display text-lg tracking-tight">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink">
              <img src="/weidert-mark.svg" alt="" className="h-5 w-5" />
            </span>
            Weidert Works
          </p>
          <Link href="/new" className={`${btnBrand} px-3 py-2`}>
            New
          </Link>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
