export type DprItem = {
  id: string;
  label: string;
  plannedQty: string;
  completedQty: string;
  worker: string;
  /** Set when the worker was picked from the project's plumbers / labour. */
  plumberId?: string;
  delayReason: string;
};
