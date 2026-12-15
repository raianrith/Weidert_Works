import { formatWhen } from "./rules";
import type { AppRole, Person, WorkItem } from "./types";

export const SIGNED_IN_WINDOW_MS = 2 * 60 * 1000;

const finished = new Set<WorkItem["status"]>(["shipped", "closed"]);

export function isSignedIn(lastSeen: string | null | undefined, now = Date.now()) {
  if (!lastSeen) return false;
  const seen = new Date(lastSeen).getTime();
  if (Number.isNaN(seen)) return false;
  return now - seen < SIGNED_IN_WINDOW_MS;
}

export function formatSeen(value: string | null | undefined, now = Date.now()) {
  if (!value) return "Never";
  const seen = new Date(value).getTime();
  if (Number.isNaN(seen)) return "Never";
  const delta = now - seen;
  if (delta < SIGNED_IN_WINDOW_MS) return "Just now";
  const minutes = Math.round(delta / 60000);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 36) return `${hours} hr ago`;
  return formatWhen(value);
}

export function roleName(roles: AppRole[], slug: string) {
  return roles.find((role) => role.slug === slug)?.name || slug.replaceAll("_", " ");
}

export function personWork(person: Person, items: WorkItem[]) {
  const email = person.email?.toLowerCase();
  const submitted = items.filter((item) => {
    if (item.requester_name === person.name) return true;
    return Boolean(email && item.requester_email?.toLowerCase() === email);
  });
  const owned = items.filter((item) => item.owner_id === person.id);
  const completed = owned.filter((item) => finished.has(item.status));
  const toWork = owned.filter((item) => !finished.has(item.status) && item.status !== "declined");
  const declined = owned.filter((item) => item.status === "declined");
  return { submitted, toWork, completed, declined };
}
