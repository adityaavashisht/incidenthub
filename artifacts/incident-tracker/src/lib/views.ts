import type { Incident } from "@workspace/api-client-react";
import { CURRENT_USER } from "./current-user";

export type SavedViewKey =
  | "critical"
  | "mine"
  | "unassigned"
  | "stale"
  | "resolved-today";

const HOUR = 60 * 60 * 1000;
const STALE_THRESHOLD_MS = 12 * HOUR;
const RESOLVED_TODAY_MS = 24 * HOUR;
const ACTIVE_STATUSES = ["Open", "In Progress"];

export interface SavedView {
  key: SavedViewKey;
  label: string;
  description: string;
  /** Tailwind text-color class used to tint the view icon. */
  tint: string;
  predicate: (incident: Incident, now: number) => boolean;
}

export const SAVED_VIEWS: SavedView[] = [
  {
    key: "critical",
    label: "Critical",
    description: "Active P1 & P2 incidents",
    tint: "text-red-500",
    predicate: (i) =>
      (i.severity === "P1" || i.severity === "P2") &&
      ACTIVE_STATUSES.includes(i.status),
  },
  {
    key: "mine",
    label: "Assigned to me",
    description: `Owned by ${CURRENT_USER}`,
    tint: "text-blue-400",
    predicate: (i) => i.owner === CURRENT_USER,
  },
  {
    key: "unassigned",
    label: "Unassigned",
    description: "No owner yet",
    tint: "text-zinc-400",
    predicate: (i) => !i.owner || i.owner.toLowerCase() === "unassigned",
  },
  {
    key: "stale",
    label: "Needs attention",
    description: "Active, no update in 12h+",
    tint: "text-amber-500",
    predicate: (i, now) =>
      ACTIVE_STATUSES.includes(i.status) &&
      now - new Date(i.updatedAt).getTime() > STALE_THRESHOLD_MS,
  },
  {
    key: "resolved-today",
    label: "Resolved today",
    description: "Closed out in the last 24h",
    tint: "text-emerald-400",
    predicate: (i, now) =>
      i.status === "Resolved" &&
      now - new Date(i.updatedAt).getTime() < RESOLVED_TODAY_MS,
  },
];

export function getSavedView(
  key: string | null | undefined,
): SavedView | undefined {
  if (!key) return undefined;
  return SAVED_VIEWS.find((v) => v.key === key);
}
