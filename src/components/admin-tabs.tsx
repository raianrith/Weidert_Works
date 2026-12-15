"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/people", label: "People & disciplines" },
  { href: "/active", label: "Active users" },
  { href: "/roles", label: "Roles" },
];

export function AdminTabs() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Admin Hub">
      {tabs.map((tab) => {
        const selected = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            role="tab"
            aria-selected={selected}
            className={`rounded-full px-3.5 py-1.5 text-sm transition duration-300 ease-out ${
              selected ? "bg-ink text-paper" : "border border-line bg-card text-ink hover:border-ink/20"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
