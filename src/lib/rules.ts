import { isSolutionsDirectory } from "./solutions-directory";
import { STATUS_LABEL, type Discipline, type Status, type WorkItem } from "./types";

export function ownsItemDiscipline(
  actorId: string | null | undefined,
  disciplineId: string,
  disciplines: Pick<Discipline, "id" | "owner_id">[],
) {
  if (!actorId) return false;
  return disciplines.some((discipline) => discipline.id === disciplineId && discipline.owner_id === actorId);
}

type DisciplineRef = Pick<Discipline, "id" | "slug" | "name">;

export function missingForActive(item: Partial<WorkItem>, disciplines: DisciplineRef[] = []): string[] {
  const missing: string[] = [];
  if (isSolutionsDirectory(item.discipline_id, disciplines)) {
    if (!item.owner_id) missing.push("Owner");
    if (!item.request_purpose) missing.push("What is this for?");
    if (!item.app_area) missing.push("Where in the app?");
    if (!item.request_notes?.trim()) missing.push("What should we know?");
    if (!item.impact?.trim()) missing.push("Impact");
    if (!item.review_date) missing.push("Review date");
    if (!item.target_date) missing.push("Target date");
    return missing;
  }
  if (!item.owner_id) missing.push("Owner");
  if (!item.problem?.trim()) missing.push("Impact Statement/The 'Why'");
  if (!item.scope?.trim()) missing.push("Scope");
  if (!item.definition_of_done?.trim()) missing.push("Definition of done");
  if (!item.success_measure?.trim()) missing.push("Success measure");
  if (!item.review_date) missing.push("Review date");
  if (!item.target_date) missing.push("Target date");
  if (!item.productive_task_list_id?.trim()) missing.push("Productive task list ID");
  if (item.breadth === "agency" && !item.elt_confirmed) missing.push("ELT confirmation at L10");
  return missing;
}

export function statusBlockReason(
  item: Partial<WorkItem>,
  status: Status,
  disciplines: DisciplineRef[] = [],
): string | null {
  if (status === "declined" && !item.decline_reason?.trim()) {
    return "Record why this was declined.";
  }
  if (item.item_type === "fix" && status === "active") {
    return "A fix stays with the lead. Send it to project review if it should become Active.";
  }
  if (["active", "shipped", "closed"].includes(status) && item.item_type !== "fix") {
    const gaps = missingForActive({ ...item, status }, disciplines);
    if (gaps.length) return `Still needed before ${STATUS_LABEL[status]}: ${gaps.join(", ")}.`;
  }
  if (["shipped", "closed"].includes(status) && item.item_type !== "fix" && !item.documentation_url?.trim()) {
    return "Shipped work needs a link to the documentation. Until How We Work exists, use the doc’s current location.";
  }
  if (status === "approved" && item.breadth === "agency" && !item.elt_confirmed) {
    return "Agency-wide work needs ELT confirmation at L10 before it can be approved.";
  }
  return null;
}

export function formatDay(value: string | null | undefined) {
  if (!value) return null;
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export function compareWork(a: WorkItem, b: WorkItem) {
  const rock = Number(b.item_type === "rock") - Number(a.item_type === "rock");
  if (rock) return rock;
  if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
  return a.created_at < b.created_at ? 1 : -1;
}

export function moveWork(list: WorkItem[], from: number, to: number): WorkItem[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const movingRock = list[from].item_type === "rock";
  const rockCount = list.reduce((count, item) => count + Number(item.item_type === "rock"), 0);
  const bounded = movingRock ? Math.min(to, Math.max(rockCount - 1, 0)) : Math.max(to, rockCount);
  if (bounded === from) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(bounded, 0, item);
  return next;
}

export function sortOrderUpdates(ordered: WorkItem[]) {
  const slots = ordered.map((item) => Number(item.sort_order)).sort((a, b) => a - b);
  for (let index = 1; index < slots.length; index += 1) {
    if (slots[index] <= slots[index - 1]) slots[index] = slots[index - 1] + 1;
  }
  return ordered.flatMap((item, index) =>
    Number(item.sort_order) === slots[index] ? [] : [{ id: item.id, sort_order: slots[index] }],
  );
}

export function formatWhen(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}
