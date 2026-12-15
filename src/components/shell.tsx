"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  Building2,
  ClipboardList,
  Columns3,
  Inbox,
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
    {
      label: "Shared",
      items: [{ href: "/people", label: "People & disciplines", icon: Users }],
    },
  ];
  const { email, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  const nav = (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-6 pt-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/50">Intranet</p>
        <Link href="/" className="mt-2 flex items-center gap-2 font-display text-2xl tracking-tight text-paper">
          <span className="h-3 w-3 shrink-0 rounded-sm bg-brand" aria-hidden />
          Weidert Works
        </Link>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="px-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white/45">
              {group.label}
            </p>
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
        ))}
      </nav>
      <div className="border-t border-white/10 p-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/45">Signed in</p>
        <p className="mt-2 text-sm font-medium text-paper">{actor?.name || "Account"}</p>
        <p className="truncate text-xs text-white/55">{email}</p>
        <button type="button" onClick={() => signOut()} className="mt-3 text-xs text-[#FFB27A]">
          Sign out
        </button>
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
          <p className="font-display text-lg">Weidert Works</p>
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
