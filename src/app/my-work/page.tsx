"use client";

import { OwnerHome } from "@/components/owner-home";
import { useStore } from "@/components/store";

export default function MyWorkPage() {
  const { actor, loading } = useStore();

  if (loading) return <p className="text-sm text-muted">Loading…</p>;
  if (!actor) return <p className="text-sm text-muted">Sign in to see your work.</p>;

  return <OwnerHome personId={actor.id} />;
}
