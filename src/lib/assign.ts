import { supabase } from "./supabase";

export async function assignWorkOwner(id: string, ownerId: string | null) {
  const client = supabase;
  if (!client) throw new Error("Supabase is not configured.");
  const { error } = await client.from("work_items").update({ owner_id: ownerId }).eq("id", id);
  if (error) throw new Error(error.message);
}
