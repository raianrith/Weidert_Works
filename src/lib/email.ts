import { allowedEmailDomain } from "./supabase";

export function isWeidertEmail(email: string | null | undefined) {
  if (!email) return false;
  return email.trim().toLowerCase().endsWith(`@${allowedEmailDomain.toLowerCase()}`);
}
