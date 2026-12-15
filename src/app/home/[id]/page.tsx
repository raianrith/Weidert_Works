"use client";

import { useParams } from "next/navigation";
import { OwnerHome } from "@/components/owner-home";

export default function PersonHomePage() {
  const params = useParams<{ id: string }>();
  return <OwnerHome personId={params.id} />;
}
