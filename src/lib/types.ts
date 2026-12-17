export type Role = string;

export type AppRole = {
  slug: string;
  name: string;
  description: string;
  system: boolean;
  sort_order: number;
};

export type ItemType = "fix" | "project" | "rock";

export type Breadth = "discipline" | "agency";

export type Status =
  | "proposed"
  | "approved"
  | "parked"
  | "declined"
  | "active"
  | "shipped"
  | "closed";

export type Person = {
  id: string;
  name: string;
  email: string | null;
  role: Role;
  active: boolean;
  last_seen_at: string | null;
  created_at: string;
};

export type Discipline = {
  id: string;
  name: string;
  slug: string;
  owner_id: string | null;
  sort_order: number;
};

export type WorkItem = {
  id: string;
  title: string;
  description: string;
  attachment_url: string | null;
  item_type: ItemType;
  breadth: Breadth;
  discipline_id: string;
  status: Status;
  requester_name: string;
  requester_email: string | null;
  owner_id: string | null;
  decline_reason: string | null;
  problem: string | null;
  scope: string | null;
  definition_of_done: string | null;
  success_measure: string | null;
  review_date: string | null;
  affected: string | null;
  estimated_hours: number | null;
  target_date: string | null;
  documentation_url: string | null;
  productive_task_list_id: string | null;
  request_purpose: string | null;
  app_area: string | null;
  request_notes: string | null;
  impact: string | null;
  elt_confirmed: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export const STATUSES: Status[] = [
  "proposed",
  "approved",
  "parked",
  "declined",
  "active",
  "shipped",
  "closed",
];

export const STATUS_LABEL: Record<Status, string> = {
  proposed: "Proposed",
  approved: "Approved",
  parked: "Parked",
  declined: "Declined",
  active: "Active",
  shipped: "Shipped",
  closed: "Closed",
};

export const TYPE_LABEL: Record<ItemType, string> = {
  fix: "Fix",
  project: "Project",
  rock: "Rock",
};

export const PRODUCTIVE_PROJECT = "WGI On the Business";

export const DEFAULT_TASKS = [
  "Implementation",
  "Project Rollout",
  "Documentation Created or Updated",
  "Success Review",
];
