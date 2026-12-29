import type { SupervisorStatId } from "@/services/mobileStats";

import type { WorkIconKey } from "./index";

/** The work icon for each stat (Home stats, Stats screen, stat detail). */
export const STAT_WORK_ICON: Record<SupervisorStatId, WorkIconKey> = {
  "survey-done": "survey",
  "conversion-done": "conversion",
  "gi-done": "gi",
  "jmr-done": "jmr",
  "job-card-done": "jmr",
  "gc-done": "gc",
  "site-expenses-done": "siteExpenses",
  laying: "laying",
  "flushing-testing": "testing",
  "valve-chamber": "valve",
  "pre-commissioning": "pre",
  commissioning: "commissioning",
  dpr: "dpr",
  planning: "planning",
  "pole-marker": "route",
  "route-marker": "route",
  "complaint-customer": "complaint",
  "total-pbg-assignment": "pbg",
  "total-connection-done": "connection",
  "total-connection-remark": "complaint",
  "needs-attention": "attention",
  "total-conversion-done": "conversion",
  "customer-resolve": "customer",
};

export function statWorkIcon(id: string): WorkIconKey {
  return STAT_WORK_ICON[id as SupervisorStatId] ?? "survey";
}

/** Admin-map stage keys (customer-map stages) to work icons. */
export const MAP_STAGE_WORK_ICON: Record<string, WorkIconKey> = {
  "survey-done": "survey",
  "gi-done": "gi",
  "gc-done": "gc",
  "laying-done": "laying",
  "flushing-testing-done": "testing",
  "valve-chamber-done": "valve",
  "pre-commissioning-done": "pre",
  commissioning: "commissioning",
  "conversion-done": "conversion",
  "connection-done": "connection",
  "pole-marker-done": "route",
  "route-marker-done": "route",
  "site-expenses-done": "siteExpenses",
  "jmr-done": "jmr",
  "job-card-done": "jmr",
  "gi-bill-done": "pbg",
  "gc-bill-done": "pbg",
  "conversion-bill-done": "pbg",
};
