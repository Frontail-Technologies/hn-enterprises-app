import { EXPENSE_COLOR, type ExpenseIconKey } from "@/components/icons";
import type { ExpenseCategory } from "@/services/expenses.service";

/** Colour of an expense category (same as its icon: see components/icons ExpenseIcon). */
type ExpenseCategoryVisual = { color: string };

export function getExpenseCategoryVisual(category: ExpenseCategory): ExpenseCategoryVisual {
  return { color: EXPENSE_COLOR[category as ExpenseIconKey] ?? EXPENSE_COLOR.other_expense };
}
