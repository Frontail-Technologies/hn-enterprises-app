import { dprTaskTemplates } from '@/constants/dprTasks';
import type { PlanningEvidenceFile, ProjectDpr, ProjectDprManpower, ProjectPlan, ProjectTaskWorker } from '@/services/planning.service';
import type { DprItem } from '@/types/planning';
import type { EvidenceFile } from '@/types/evidence';
import { isEvidenceDirty } from '@/utils/evidenceSnapshot';
import { isEqualSnapshot } from '@/utils/isEqualSnapshot';

export const initialDprItems: DprItem[] = dprTaskTemplates.map((task) => ({
  id: task.id,
  label: task.label,
  plannedQty: '',
  doneQty: '',
  delayReason: '',
  workers: [],
}));

export function fromPlanningEvidence(files: PlanningEvidenceFile[]): EvidenceFile[] {
  return files.map((file) => ({
    id: file.id,
    fileName: file.fileName,
    fileUrl: file.fileUrl,
    uri: file.fileUrl,
    mimeType: file.mimeType,
    capturedAt: file.capturedAt,
    status: 'Uploaded',
  }));
}

export function computeDprScopeKey(projectId: string | undefined, date: string | undefined, userId: string | undefined): string {
  return `${projectId ?? ''}::${date ?? ''}::${userId ?? ''}`;
}

export function shouldHydrateDprDraft(hydratedFor: string | null, scopeKey: string, isLoading: boolean): boolean {
  return !isLoading && hydratedFor !== scopeKey;
}

export type DprDraftState = {
  items: DprItem[];
  manpower: ProjectDprManpower[];
  remarks: string;
  evidence: EvidenceFile[];
};

/**
 * Form state from the saved DPR, with the day's plan filling the "planned"
 * column wherever the DPR has no planned quantity of its own.
 */
export function buildDprDraft(existing: ProjectDpr | undefined, plan?: ProjectPlan): DprDraftState {
  const planTask = new Map((plan?.tasks ?? []).map((task) => [task.id, task]));
  const items = dprTaskTemplates.map((task) => {
    const match = existing?.tasks.find((item) => item.id === task.id);
    const planned = planTask.get(task.id);
    return {
      id: task.id,
      label: task.label,
      plannedQty: match?.plannedQty || planned?.qty || '',
      doneQty: match?.doneQty ?? '',
      delayReason: match?.delayReason ?? '',
      // A saved DPR keeps its own workers; a new one starts from the plan's.
      workers: existing ? (match?.workers ?? []) : (planned?.workers ?? []),
    };
  });
  return {
    items,
    manpower: existing?.manpower?.length ? existing.manpower : unionWorkers(items.map((item) => item.workers)),
    remarks: existing?.remarks ?? '',
    evidence: fromPlanningEvidence(existing?.evidence ?? []),
  };
}

/** Everyone on any task, each person once (plumberId, else name). */
export function unionWorkers(groups: ProjectTaskWorker[][]): ProjectDprManpower[] {
  const seen = new Set<string>();
  const result: ProjectDprManpower[] = [];
  for (const group of groups) {
    for (const worker of group) {
      const key = worker.plumberId ?? `name:${worker.name.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(worker);
    }
  }
  return result;
}

type DprItemSnapshot = Record<string, { plannedQty: string; doneQty: string; delayReason: string; workers: string }>;

export function normalizeDprItems(items: DprItem[]): DprItemSnapshot {
  return Object.fromEntries(
    items.map((item) => [
      item.id,
      { plannedQty: item.plannedQty, doneQty: item.doneQty, delayReason: item.delayReason, workers: manpowerKey(item.workers ?? []) },
    ]),
  );
}

function manpowerKey(rows: ProjectDprManpower[]) {
  return rows
    .map((row) => row.plumberId ?? `name:${row.name}`)
    .sort()
    .join('|');
}

export function hasDprContentChanged(current: DprDraftState, baseline: DprDraftState): boolean {
  const itemsChanged = !isEqualSnapshot(normalizeDprItems(current.items), normalizeDprItems(baseline.items));
  const manpowerChanged = manpowerKey(current.manpower) !== manpowerKey(baseline.manpower);
  const remarksChanged = current.remarks !== baseline.remarks;
  const evidenceChanged = isEvidenceDirty(current.evidence, baseline.evidence);
  return itemsChanged || manpowerChanged || remarksChanged || evidenceChanged;
}

/** A DPR that isn't submitted yet can be submitted even without edits (e.g. a plan-prefilled one). */
export function requiresDprWorkflowTransition(status: ProjectDpr['status'] | undefined): boolean {
  return status !== 'submitted' && status !== 'approved';
}
