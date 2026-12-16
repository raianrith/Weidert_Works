import type { Person } from "./types";

const ACTING_REVIEW_EMAIL = "nmertes@weidert.com";
const ACTING_REVIEW_NAME = "nicole mertes";

export function actingReviewer(people: Person[]): Person | undefined {
  return (
    people.find((person) => person.email?.toLowerCase() === ACTING_REVIEW_EMAIL) ||
    people.find((person) => person.name.trim().toLowerCase() === ACTING_REVIEW_NAME)
  );
}
