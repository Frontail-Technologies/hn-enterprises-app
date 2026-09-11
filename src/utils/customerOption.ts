import type { CustomerOption } from '@/services/customers.service';

/**
 * Canonical customer identity for any selector/picker: names are not
 * unique, so BR/TR Number is always shown alongside the name. Mirrors the
 * frontend's toCustomerSelectOption so both platforms don't format this
 * differently.
 */
export function formatCustomerDisplay(option: Pick<CustomerOption, 'name' | 'trBpNo'>): string {
  const name = option.name?.trim();
  const trBpNo = option.trBpNo?.trim();

  if (name && trBpNo) return `${name} — ${trBpNo}`;
  if (name) return name;
  if (trBpNo) return `BR/TR: ${trBpNo}`;
  return 'Unnamed Customer';
}
