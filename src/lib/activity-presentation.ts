import type { Href } from "expo-router";

import type { ActivityEntry } from "@/types/activity";

/**
 * The one place mobile turns a backend activity `type` into a display bucket
 * (icon/tone) and a tap target. The backend owns titles/descriptions/actor
 * resolution - this only formats and links.
 */

export type ActivityDisplayCategory = "Customer" | "Work" | "Survey" | "DPR" | "Expense" | "Complaint" | "System";

export function activityDisplayCategory(type: string): ActivityDisplayCategory {
  switch (type) {
    case "customer":
      return "Customer";
    case "work_progress":
      return "Work";
    case "survey":
      return "Survey";
    case "dpr":
      return "DPR";
    case "expense":
      return "Expense";
    case "complaint":
      return "Complaint";
    default:
      return "System";
  }
}

/**
 * Deep link for an activity row, or null when the row has no supported
 * destination (e.g. a system event with no customer). Never invents a
 * destination that didn't exist before.
 */
export function activityRoute(entry: ActivityEntry): Href | null {
  const customerId = entry.customer?.id;

  if (entry.type === "expense") {
    return entry.entityId ? ({ pathname: "/expenses/[id]", params: { id: entry.entityId } } as Href) : null;
  }

  if (entry.type === "work_progress" || entry.type === "survey") {
    return customerId
      ? ({ pathname: "/work/[id]", params: { id: customerId } } as Href)
      : ({ pathname: "/work" } as Href);
  }

  // customer / complaint / dpr / anything else with a customer → Customer Detail
  if (customerId) {
    return { pathname: "/customers/[id]", params: { id: customerId } } as Href;
  }

  return null;
}

/** "Arbaz Khan · BR/TR TR-1024" style secondary line, or null. */
export function activityCustomerLabel(entry: ActivityEntry): string | null {
  if (!entry.customer) return null;
  const { name, trBpNumber } = entry.customer;
  return trBpNumber ? `${name} · ${trBpNumber}` : name;
}

/** "by Admin User" / "by Admin User · for Supervisor A" when acted on behalf. */
export function activityActorLabel(entry: ActivityEntry): string | null {
  if (!entry.actor) return null;
  const base = `by ${entry.actor.name}`;
  if (entry.onBehalfOf?.name && entry.onBehalfOf.name !== entry.actor.name) {
    return `${base} · for ${entry.onBehalfOf.name}`;
  }
  return base;
}
