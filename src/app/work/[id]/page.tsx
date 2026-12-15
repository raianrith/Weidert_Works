"use client";

import { useParams } from "next/navigation";
import { WorkEditor } from "@/components/work-editor";
import { useStore } from "@/components/store";

export default function WorkDetailPage() {
  const params = useParams<{ id: string }>();
  const { items, loading } = useStore();
  const item = items.find((row) => row.id === params.id);

  if (loading) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  if (!item) {
    return <p className="text-sm text-muted">This request is not on the board.</p>;
  }

  return <WorkEditor item={item} />;
}
