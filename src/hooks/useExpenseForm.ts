import { useEffect, useMemo, useRef, useState } from 'react';

import { expenseStatusOptions, SUPERVISOR_VISIBLE_EXPENSE_CATEGORIES } from '@/constants/expenses';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  useCreateExpenseMutation,
  useCustomerOptionsQuery,
  useExpenseQuery,
  useMasterValuesQuery,
  usePlumbersOptionsQuery,
  useProjectsQuery,
  useUpdateExpenseMutation,
} from '@/queries';
import { ApiError } from '@/services/apiClient';
import type { CustomerOption } from '@/services/customers.service';
import { plumberLabel } from '@/services/plumbers.service';
import { expenseCategoryOptions, type ExpenseCategory, type ExpenseRecord, type ExpenseStatus } from '@/services/expenses.service';
import type { ExpenseDraft } from '@/types/expenses';
import { normalizeError } from '@/utils/normalizeError';

export const draftStatusOptions = expenseStatusOptions.filter(
  (option): option is { label: string; value: ExpenseStatus } => option.value !== 'All',
);

export type ExpenseFieldKey = 'purpose' | 'amount';

/** Project picker value for "General / office (no project)" (stored as "" on the draft). */
export const NO_PROJECT = 'none';

function customerStub(id: string, name: string, projectId = ''): CustomerOption {
  return { id, name, trBpNo: '', projectId, projectName: '', address: '' };
}

function emptyDraft(defaultCategory: ExpenseCategory): ExpenseDraft {
  return {
    category: defaultCategory,
    purpose: '',
    paidTo: '',
    plumberId: '',
    customerId: '',
    projectId: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    paymentMode: 'cash',
    status: 'draft',
    remarks: '',
    evidence: [],
  };
}

function toDraft(expense: ExpenseRecord): ExpenseDraft {
  return {
    category: expense.category,
    purpose: expense.purpose,
    paidTo: expense.paidTo,
    plumberId: expense.plumberId,
    customerId: expense.customerId,
    projectId: expense.projectId,
    amount: expense.amount,
    date: expense.date,
    paymentMode: expense.paymentMode,
    status: expense.status,
    remarks: expense.remarks,
    evidence: expense.evidence,
  };
}

/** "cash" -> "Cash", "bank_transfer" -> "Bank Transfer" (when no master value matches). */
function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

export function useExpenseForm(expenseId?: string) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const detailQuery = useExpenseQuery(expenseId);
  const createMutation = useCreateExpenseMutation();
  const updateMutation = useUpdateExpenseMutation();
  const projectsQuery = useProjectsQuery();
  const paymentModesQuery = useMasterValuesQuery('Payment Types');

  const categoryOptions = useMemo(
    () =>
      user?.role === 'supervisor'
        ? expenseCategoryOptions.filter((option) =>
            SUPERVISOR_VISIBLE_EXPENSE_CATEGORIES.includes(option.value),
          )
        : expenseCategoryOptions,
    [user?.role],
  );
  const defaultCategory: ExpenseCategory = user?.role === 'supervisor' ? 'plumber_payment' : 'worker_payment';

  // Seeds the form at once when the detail is already cached (no fetch of every expense).
  const cached = detailQuery.data;
  const detail = detailQuery.data;

  const [initial, setInitial] = useState<ExpenseDraft>(() => (cached ? toDraft(cached) : emptyDraft(defaultCategory)));
  const [draft, setDraft] = useState<ExpenseDraft>(() => (cached ? toDraft(cached) : emptyDraft(defaultCategory)));
  const [errors, setErrors] = useState<Partial<Record<ExpenseFieldKey, string>>>({});

  // Project: the user's projects (server-scoped) + "General / office". A
  // customer belongs to one project, so picking a customer fills the project
  // and picking a project narrows the customers.
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
  const projectOptions = useMemo(
    () => [
      ...projects.map((project) => ({ label: project.name, value: project.id })),
      { label: 'General / office (no project)', value: NO_PROJECT },
    ],
    [projects],
  );

  const [customerSearch, setCustomerSearch] = useState('');
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerOption | null>(() =>
    cached?.customerId ? customerStub(cached.customerId, cached.customerName, cached.projectId) : null,
  );
  const customerOptionsQuery = useCustomerOptionsQuery(customerSearch, draft.projectId || undefined);
  const customerOptions = customerOptionsQuery.data ?? [];
  // Plumbers / labour on the chosen project (everyone the user may pick when none).
  const plumbersQuery = usePlumbersOptionsQuery(draft.projectId ? { projectId: draft.projectId } : {});
  const mountPlaceholder = useRef<ExpenseDraft>(cached ? toDraft(cached) : emptyDraft(defaultCategory));
  const hydratedRef = useRef<boolean>(!expenseId || Boolean(detailQuery.data));

  useEffect(() => {
    if (hydratedRef.current || !detailQuery.data) return;
    hydratedRef.current = true;
    const seeded = toDraft(detailQuery.data);
    setInitial(seeded);
    setDraft((current) =>
      JSON.stringify(current) === JSON.stringify(mountPlaceholder.current) ? seeded : current,
    );
    if (detailQuery.data.customerId) {
      setSelectedCustomer(customerStub(detailQuery.data.customerId, detailQuery.data.customerName, detailQuery.data.projectId));
    }
  }, [detailQuery.data]);

  // New expense, user on exactly one project: start with it chosen.
  const projectSeededRef = useRef(false);
  useEffect(() => {
    if (expenseId || projectSeededRef.current || projects.length !== 1) return;
    projectSeededRef.current = true;
    const only = projects[0].id;
    setDraft((current) => (current.projectId ? current : { ...current, projectId: only }));
    setInitial((current) => (current.projectId ? current : { ...current, projectId: only }));
  }, [expenseId, projects]);

  const isEdit = Boolean(expenseId);
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(initial), [draft, initial]);

  const hasDetail = Boolean(detail);
  const detailError = detailQuery.error instanceof ApiError ? detailQuery.error : null;
  const loading = isEdit && !hasDetail && detailQuery.isLoading;
  const notFound = isEdit && !hasDetail && detailError?.status === 404;
  const loadError = isEdit && !hasDetail && detailQuery.isError && !notFound;

  const plumberOptions = useMemo(
    () => (plumbersQuery.data ?? []).map((plumber) => ({ label: plumberLabel(plumber), value: plumber.id })),
    [plumbersQuery.data],
  );
  // Approving / rejecting is the admin's job (the server refuses it from anyone
  // else): supervisors only choose Draft or Submitted. An expense the admin has
  // already approved / rejected shows its status read-only.
  const canReview = user?.role === 'admin' || user?.role === 'super_admin';
  const statusLocked = !canReview && (draft.status === 'approved' || draft.status === 'rejected');
  const statusOptions = useMemo(
    () =>
      canReview || statusLocked
        ? draftStatusOptions
        : draftStatusOptions.filter((option) => option.value === 'draft' || option.value === 'submitted'),
    [canReview, statusLocked],
  );

  const paymentModeOptions = useMemo(
    () => (paymentModesQuery.data ?? []).map((mode) => ({ label: mode, value: mode })),
    [paymentModesQuery.data],
  );
  // The draft starts as 'cash' (and old expenses may be stored in lower case):
  // use the master value spelled the way the admin set it ("Cash", "UPI"...).
  const paymentMode = useMemo(() => {
    const match = paymentModeOptions.find((option) => option.value.toLowerCase() === draft.paymentMode.toLowerCase());
    return match?.value ?? titleCase(draft.paymentMode);
  }, [paymentModeOptions, draft.paymentMode]);

  const updateDraft = <K extends keyof ExpenseDraft>(key: K, value: ExpenseDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    if (key === 'purpose' || key === 'amount') {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const validate = (): { errors: Partial<Record<ExpenseFieldKey, string>>; firstInvalid: ExpenseFieldKey | null } => {
    const next: Partial<Record<ExpenseFieldKey, string>> = {};
    if (!draft.purpose.trim()) next.purpose = 'Purpose is required.';
    if (!draft.amount.trim()) next.amount = 'Amount is required.';
    setErrors(next);
    const order: ExpenseFieldKey[] = ['purpose', 'amount'];
    const firstInvalid = order.find((key) => next[key]) ?? null;
    return { errors: next, firstInvalid };
  };

  const save = async (): Promise<{ ok: boolean; firstInvalid?: ExpenseFieldKey | null }> => {
    if (isEdit && !dirty) return { ok: true };

    const { firstInvalid } = validate();
    if (firstInvalid) return { ok: false, firstInvalid };

    try {
      if (expenseId) {
        const saved = await updateMutation.mutateAsync({ id: expenseId, input: { ...draft, paymentMode } });
        setInitial(toDraft(saved));
        showToast('Expense updated', 'success');
      } else {
        await createMutation.mutateAsync({ ...draft, paymentMode });
        showToast('Expense added', 'success');
      }
      return { ok: true };
    } catch (error) {
      console.error('[useExpenseForm] save failed', { expenseId, category: draft.category, error });
      showToast(normalizeError(error, 'Unable to save expense'), 'error');
      return { ok: false };
    }
  };

  return {
    draft,
    errors,
    updateDraft,
    save,
    isEdit,
    /** Why a saved expense is view only: locked by an admin, or (supervisors) no longer a draft. */
    viewOnly: detail?.isLocked ? ('locked' as const) : detail && !canReview && detail.status !== 'draft' ? ('submitted' as const) : null,
    /** Saving now submits it, and after that the supervisor can't change it. */
    submitIsFinal: !canReview && draft.status === 'submitted',
    isSaving,
    dirty,
    loading,
    loadError,
    notFound,
    refetchDetail: detailQuery.refetch,
    plumberOptions,
    plumbersLoading: plumbersQuery.isLoading,
    plumbersError: plumbersQuery.isError,
    refetchPlumbers: plumbersQuery.refetch,
    paymentModeOptions,
    paymentMode,
    modesLoading: paymentModesQuery.isLoading,
    modesError: paymentModesQuery.isError,
    refetchModes: paymentModesQuery.refetch,
    categoryOptions,
    statusOptions,
    statusLocked,
    projectOptions,
    projectValue: draft.projectId || NO_PROJECT,
    projectsLoading: projectsQuery.isLoading,
    projectsError: projectsQuery.isError,
    refetchProjects: projectsQuery.refetch,
    onChangeProject: (value: string) => {
      const projectId = value === NO_PROJECT ? '' : value;
      if (projectId === draft.projectId) return;
      // A customer from another project (or any customer for "general") no longer fits.
      const keepCustomer = Boolean(projectId) && selectedCustomer?.projectId === projectId;
      if (!keepCustomer) setSelectedCustomer(null);
      setDraft((current) => ({ ...current, projectId, customerId: keepCustomer ? current.customerId : '' }));
    },
    /** Old expense whose customer was deleted: the name saved on it. */
    deletedCustomerName: detail?.customerDeleted && !draft.customerId ? detail.customerName : '',
    selectedCustomer,
    onSelectCustomer: (option: CustomerOption) => {
      setSelectedCustomer(option);
      // The customer's project wins (the server stores it that way too).
      setDraft((current) => ({ ...current, customerId: option.id, projectId: option.projectId || current.projectId }));
    },
    onClearCustomer: () => {
      setSelectedCustomer(null);
      updateDraft('customerId', '');
    },
    customerOptions,
    customerSearch,
    onCustomerSearchChange: setCustomerSearch,
    customerPickerOpen,
    setCustomerPickerOpen,
    customersLoading: customerOptionsQuery.isLoading,
    customersError: customerOptionsQuery.isError,
    refetchCustomers: customerOptionsQuery.refetch,
  };
}
