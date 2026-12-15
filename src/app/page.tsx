"use client";

import { AgencyOverview } from "@/components/agency-overview";
import { OwnerHome } from "@/components/owner-home";
import { useStore } from "@/components/store";

export default function HomePage() {
  const { actor, disciplines } = useStore();
  const owns = actor && disciplines.some((discipline) => discipline.owner_id === actor.id);
  if (owns && actor) return <OwnerHome personId={actor.id} />;
  return <AgencyOverview />;
}
