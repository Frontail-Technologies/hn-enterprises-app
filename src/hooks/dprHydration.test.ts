import {
  buildDprDraft,
  computeDprScopeKey,
  hasDprContentChanged,
  initialDprItems,
  requiresDprWorkflowTransition,
  shouldHydrateDprDraft,
  unionWorkers,
  type DprDraftState,
} from './dprHydration';
import type { ProjectDpr, ProjectPlan } from '@/services/planning.service';

function makeDpr(overrides: Partial<ProjectDpr> = {}): ProjectDpr {
  return {
    id: 'dpr-1',
    projectId: 'proj-1',
    projectName: 'Project A',
    supervisorId: 'sup-1',
    supervisorName: 'Amit',
    date: '2026-01-01',
    tasks: [{ id: 'survey', plannedQty: '10', doneQty: '8', delayReason: '' }],
    manpower: [{ plumberId: 'pl-1', name: 'Ramesh', category: 'plumber' }],
    remarks: 'All good',
    evidence: [{ id: 'ev-1', fileName: 'photo.jpg', fileUrl: 'https://cdn.example.com/photo.jpg', mimeType: 'image/jpeg' }],
    status: 'submitted',
    submittedAt: '2026-01-01T10:00:00.000Z',
    ...overrides,
  };
}

function makePlan(overrides: Partial<ProjectPlan> = {}): ProjectPlan {
  return {
    id: 'plan-1',
    projectId: 'proj-1',
    projectName: 'Project A',
    supervisorId: 'sup-1',
    supervisorName: 'Amit',
    date: '2026-01-01',
    tasks: [
      { id: 'survey', qty: '12' },
      { id: 'gi', qty: '5' },
    ],
    remarks: null,
    status: 'approved',
    reviewNote: null,
    reviewedAt: null,
    reviewedByName: null,
    ...overrides,
  };
}

describe('buildDprDraft', () => {
  it('loads tasks, manpower, remarks and photos from a saved DPR', () => {
    const draft = buildDprDraft(makeDpr());
    expect(draft.remarks).toBe('All good');
    expect(draft.manpower).toEqual([{ plumberId: 'pl-1', name: 'Ramesh', category: 'plumber' }]);
    expect(draft.evidence).toEqual([expect.objectContaining({ id: 'ev-1', fileUrl: 'https://cdn.example.com/photo.jpg' })]);
    expect(draft.items.find((item) => item.id === 'survey')).toMatchObject({ plannedQty: '10', doneQty: '8' });
    expect(draft.items).toHaveLength(initialDprItems.length);
  });

  it('is blank with no DPR and no plan', () => {
    expect(buildDprDraft(undefined)).toEqual({ items: initialDprItems, manpower: [], remarks: '', evidence: [] });
  });

  it("fills planned quantities from the day's plan when there is no DPR yet", () => {
    const draft = buildDprDraft(undefined, makePlan());
    expect(draft.items.find((item) => item.id === 'survey')?.plannedQty).toBe('12');
    expect(draft.items.find((item) => item.id === 'gi')?.plannedQty).toBe('5');
    expect(draft.items.find((item) => item.id === 'gc')?.plannedQty).toBe('');
  });

  it("keeps the DPR's own planned quantity over the plan's", () => {
    const draft = buildDprDraft(makeDpr(), makePlan());
    expect(draft.items.find((item) => item.id === 'survey')?.plannedQty).toBe('10');
    expect(draft.items.find((item) => item.id === 'gi')?.plannedQty).toBe('5');
  });

  it('treats null remarks / evidence like blank ones', () => {
    const draft = buildDprDraft(makeDpr({ remarks: null, evidence: null }));
    expect(draft.remarks).toBe('');
    expect(draft.evidence).toEqual([]);
  });
});

describe('shouldHydrateDprDraft', () => {
  it('hydrates a fresh mount', () => {
    expect(shouldHydrateDprDraft(null, 'p::d::u', false)).toBe(true);
  });
  it('waits while loading', () => {
    expect(shouldHydrateDprDraft(null, 'p::d::u', true)).toBe(false);
  });
  it('does not re-hydrate the same scope on a background refetch', () => {
    expect(shouldHydrateDprDraft('p::d::u', 'p::d::u', false)).toBe(false);
  });
  it('re-hydrates when the scope changes', () => {
    expect(shouldHydrateDprDraft('p::d::u', 'p::d2::u', false)).toBe(true);
  });
});

describe('computeDprScopeKey', () => {
  it('is distinct per project, date and user', () => {
    expect(computeDprScopeKey('p1', '2026-01-01', 'u1')).not.toBe(computeDprScopeKey('p2', '2026-01-01', 'u1'));
    expect(computeDprScopeKey('p1', '2026-01-01', 'u1')).not.toBe(computeDprScopeKey('p1', '2026-01-02', 'u1'));
  });
  it('handles undefined parts', () => {
    expect(computeDprScopeKey(undefined, undefined, undefined)).toBe('::::');
  });
});

describe('hasDprContentChanged', () => {
  const baseline: DprDraftState = buildDprDraft(makeDpr());

  it('is false for an untouched draft', () => {
    expect(hasDprContentChanged(baseline, baseline)).toBe(false);
  });

  it('is true when a task quantity changes, false once reverted', () => {
    const changed = { ...baseline, items: baseline.items.map((item) => (item.id === 'survey' ? { ...item, doneQty: '9' } : item)) };
    expect(hasDprContentChanged(changed, baseline)).toBe(true);
    const reverted = { ...changed, items: changed.items.map((item) => (item.id === 'survey' ? { ...item, doneQty: '8' } : item)) };
    expect(hasDprContentChanged(reverted, baseline)).toBe(false);
  });

  it('is true when manpower changes, not when only the order changes', () => {
    const added = { ...baseline, manpower: [...baseline.manpower, { name: 'Sita', category: 'labour' as const }] };
    expect(hasDprContentChanged(added, baseline)).toBe(true);
    const twoBase = { ...baseline, manpower: [{ plumberId: 'a', name: 'A' }, { plumberId: 'b', name: 'B' }] };
    const swapped = { ...baseline, manpower: [{ plumberId: 'b', name: 'B' }, { plumberId: 'a', name: 'A' }] };
    expect(hasDprContentChanged(swapped, twoBase)).toBe(false);
  });

  it('is true when remarks change', () => {
    expect(hasDprContentChanged({ ...baseline, remarks: 'Rain' }, baseline)).toBe(true);
  });
});

describe('requiresDprWorkflowTransition', () => {
  it('is true with nothing filed yet or a draft', () => {
    expect(requiresDprWorkflowTransition(undefined)).toBe(true);
    expect(requiresDprWorkflowTransition('draft')).toBe(true);
  });
  it('is false once submitted or approved', () => {
    expect(requiresDprWorkflowTransition('submitted')).toBe(false);
    expect(requiresDprWorkflowTransition('approved')).toBe(false);
  });
});

describe('task workers', () => {
  const ram = { plumberId: 'pl-1', name: 'Ram', category: 'plumber' as const };
  const shyam = { plumberId: 'pl-2', name: 'Shyam', category: 'labour' as const };

  it("a new DPR takes each task's workers from the plan and builds manpower from them", () => {
    const plan = makePlan({ tasks: [{ id: 'gi', qty: '5', workers: [ram, shyam] }, { id: 'survey', qty: '2', workers: [ram] }] });
    const draft = buildDprDraft(undefined, plan);
    expect(draft.items.find((item) => item.id === 'gi')?.workers).toEqual([ram, shyam]);
    expect(draft.manpower).toEqual([ram, shyam]);
  });

  it('a saved DPR keeps its own workers and manpower', () => {
    const plan = makePlan({ tasks: [{ id: 'survey', qty: '12', workers: [shyam] }] });
    const draft = buildDprDraft(makeDpr({ tasks: [{ id: 'survey', doneQty: '3', workers: [ram] }] }), plan);
    expect(draft.items.find((item) => item.id === 'survey')?.workers).toEqual([ram]);
    expect(draft.manpower).toEqual([{ plumberId: 'pl-1', name: 'Ramesh', category: 'plumber' }]);
  });

  it('unionWorkers lists each person once', () => {
    expect(unionWorkers([[ram], [ram, shyam], [{ name: 'ram ' }]])).toHaveLength(3);
    expect(unionWorkers([[ram], [ram, shyam]])).toEqual([ram, shyam]);
  });

  it("changing a task's workers counts as a change", () => {
    const base = buildDprDraft(makeDpr());
    const items = base.items.map((item) => (item.id === 'survey' ? { ...item, workers: [ram] } : item));
    expect(hasDprContentChanged({ ...base, items }, base)).toBe(true);
  });
});
