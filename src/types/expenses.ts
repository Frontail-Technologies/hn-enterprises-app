import type { ExpenseCategory, ExpenseMode, ExpenseRecord, ExpenseStatus } from '@/services/expenses.service';
import type { EvidenceFile } from '@/types/evidence';

export type ExpenseStatusFilter = 'All' | ExpenseStatus;

export type ExpenseGridRow = ExpenseRecord;

export type ExpenseColumnKey = 'purpose' | 'paidTo' | 'amount' | 'date' | 'status';

export type ExpenseDraft = {
  category: ExpenseCategory;
  purpose: string;
  paidTo: string;
  plumberId: string;
  customerId: string;
  /** "" = general / office (no project). */
  projectId: string;
  amount: string;
  date: string;
  paymentMode: ExpenseMode;
  status: ExpenseStatus;
  remarks: string;
  evidence: EvidenceFile[];
};
