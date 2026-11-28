import type { ProjectTaskWorker } from '@/services/planning.service';

/** One task row of the project DPR form. */
export type DprItem = {
  id: string;
  label: string;
  plannedQty: string;
  doneQty: string;
  delayReason: string;
  /** Plumbers / labour on this task (prefilled from the day's plan). */
  workers: ProjectTaskWorker[];
};
