import { useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  buildDprDraft,
  computeDprScopeKey,
  hasDprContentChanged,
  initialDprItems,
  requiresDprWorkflowTransition,
  shouldHydrateDprDraft,
  unionWorkers,
  type DprDraftState,
} from '@/hooks/dprHydration';
import { successHaptic } from '@/lib/haptics';
import { useProjectDprsQuery, useProjectPlansQuery, useUpsertProjectDprMutation } from '@/queries';
import type { PlanningEvidenceFile, ProjectDprManpower, ProjectDprTask, ProjectTaskWorker } from '@/services/planning.service';
import type { EvidenceFile } from '@/types/evidence';
import type { DprItem } from '@/types/planning';
import { normalizeError } from '@/utils/normalizeError';

function toPlanningEvidence(files: EvidenceFile[]): PlanningEvidenceFile[] {
  return files
    .filter((file) => Boolean(file.fileUrl))
    .map((file) => ({
      id: file.id,
      fileName: file.fileName,
      fileUrl: file.fileUrl as string,
      mimeType: file.mimeType,
      capturedAt: file.capturedAt,
    }));
}

/**
 * The supervisor's DPR for one project and day: planned (from the day's plan
 * unless changed) vs done per task, manpower, remarks and photos.
 */
export function useDprForm() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const { projectId, projectName, date } = useLocalSearchParams<{ projectId: string; projectName?: string; date: string }>();

  const enabled = Boolean(projectId && date && user?.id);
  const dprsQuery = useProjectDprsQuery({ projectId, date }, { enabled });
  const plansQuery = useProjectPlansQuery({ projectId, date }, { enabled });
  const upsertDpr = useUpsertProjectDprMutation();

  const [items, setItems] = useState<DprItem[]>(initialDprItems);
  const [manpower, setManpower] = useState<ProjectDprManpower[]>([]);
  const [remarks, setRemarks] = useState('');
  const [evidence, setEvidence] = useState<EvidenceFile[]>([]);
  const [evidenceLoadToken, setEvidenceLoadToken] = useState(0);
  const [baseline, setBaseline] = useState<DprDraftState>({ items: initialDprItems, manpower: [], remarks: '', evidence: [] });
  const submitting = upsertDpr.isPending;

  const scopeKey = computeDprScopeKey(projectId, date, user?.id);
  const [hydratedFor, setHydratedFor] = useState<string | null>(null);
  const existing = dprsQuery.data?.[0];

  if (shouldHydrateDprDraft(hydratedFor, scopeKey, dprsQuery.isLoading || plansQuery.isLoading)) {
    const draft = buildDprDraft(existing, plansQuery.data?.[0]);
    setItems(draft.items);
    setManpower(draft.manpower);
    setRemarks(draft.remarks);
    setEvidence(draft.evidence);
    setBaseline(draft);
    setEvidenceLoadToken((token) => token + 1);
    setHydratedFor(scopeKey);
  }

  const hasContentChanges = hasDprContentChanged({ items, manpower, remarks, evidence }, baseline);
  const canSubmit = hasContentChanges || requiresDprWorkflowTransition(existing?.status);

  const totals = useMemo(
    () => ({
      planned: items.reduce((sum, item) => sum + (Number(item.plannedQty) || 0), 0),
      done: items.reduce((sum, item) => sum + (Number(item.doneQty) || 0), 0),
    }),
    [items],
  );
  const tasksFilled = useMemo(() => items.filter((item) => item.doneQty !== '').length, [items]);

  const updateItem = (id: string, field: 'plannedQty' | 'doneQty' | 'delayReason', value: string) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  /** Who works on a task; anyone new also joins today's manpower (still editable there). */
  const updateWorkers = (id: string, workers: ProjectTaskWorker[]) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, workers } : item)));
    setManpower((current) => unionWorkers([current, workers]));
  };

  /** Add or remove a plumber / labourer from today's manpower. */
  const togglePerson = (person: ProjectDprManpower) => {
    setManpower((current) =>
      current.some((row) => row.plumberId === person.plumberId)
        ? current.filter((row) => row.plumberId !== person.plumberId)
        : [...current, person],
    );
  };

  const handleSubmit = async () => {
    if (submitting || !canSubmit) return false;
    if (plansQuery.data?.[0]?.status !== 'approved') {
      showToast('The DPR opens once the plan for this day is approved.', 'error');
      return false;
    }
    try {
      const tasks: ProjectDprTask[] = items.map((item) => ({
        id: item.id,
        plannedQty: item.plannedQty || undefined,
        doneQty: item.doneQty || undefined,
        delayReason: item.delayReason || undefined,
        workers: item.workers.length ? item.workers : undefined,
      }));
      const saved = await upsertDpr.mutateAsync({
        projectId,
        date,
        tasks,
        manpower,
        remarks: remarks || undefined,
        evidence: toPlanningEvidence(evidence),
        status: 'submitted',
      });
      setBaseline(buildDprDraft(saved, plansQuery.data?.[0]));
      successHaptic();
      showToast('DPR submitted', 'success');
      return true;
    } catch (error) {
      console.error('[useDprForm] submit failed', { projectId, date, error });
      showToast(normalizeError(error, 'Unable to submit DPR'), 'error');
      return false;
    }
  };

  return {
    projectId,
    projectName: projectName || existing?.projectName || '',
    date,
    isLoading: hydratedFor !== scopeKey,
    hasPlan: Boolean(plansQuery.data?.[0]),
    /** The DPR can only be submitted against an approved plan (the server enforces it too). */
    planApproved: plansQuery.data?.[0]?.status === 'approved',
    planStatus: plansQuery.data?.[0]?.status,
    items,
    updateItem,
    updateWorkers,
    manpower,
    togglePerson,
    remarks,
    setRemarks,
    evidence,
    setEvidence,
    evidenceLoadToken,
    totals,
    tasksFilled,
    submitting,
    canSubmit,
    handleSubmit,
  };
}
