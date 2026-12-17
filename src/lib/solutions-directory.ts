import type { Discipline } from "./types";

export const SOLUTIONS_DIRECTORY_SLUG = "solutions-directory";

export const REQUEST_PURPOSES = [
  "Something broken / bug",
  "App upgrade / new feature",
  "Task not aligning",
  "Solution needs overview / content",
  "Package issue or change",
  "Request a new solution",
  "Proposal Builder",
  "Pricing / hours / sell",
  "Other",
] as const;

export const APP_AREAS = [
  "Home",
  "Solutions Catalog",
  "Solutions Overview",
  "Package Builder",
  "Proposal Builder",
  "Admin / Vault",
  "Pricing",
  "Login / access",
  "Other",
  "Not sure",
] as const;

export function isSolutionsDirectory(
  disciplineId: string | null | undefined,
  disciplines: Pick<Discipline, "id" | "slug" | "name">[],
) {
  const row = disciplines.find((discipline) => discipline.id === disciplineId);
  if (!row) return false;
  const name = row.name.trim().toLowerCase();
  return row.slug === SOLUTIONS_DIRECTORY_SLUG || name === "solutions directory" || name === "solution directory";
}
