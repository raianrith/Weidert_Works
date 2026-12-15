import { sortOrderUpdates } from "./rules";
import { supabase } from "./supabase";
import type { WorkItem } from "./types";

export async function saveWorkOrder(ordered: WorkItem[]) {
  const client = supabase;
  if (!client) throw new Error("Supabase is not configured.");
  const updates = sortOrderUpdates(ordered);
  const results = await Promise.all(
    updates.map((update) => client.from("work_items").update({ sort_order: update.sort_order }).eq("id", update.id)),
  );
  const message = results.find((result) => result.error)?.error?.message;
  if (message) throw new Error(message);
}
