import type { CustomerGridColumnKey } from '@/types/customers';
import type { FilterableColumnWithWidth } from '@/types/table';

export const customerGridColumns: FilterableColumnWithWidth<CustomerGridColumnKey>[] = [
  { key: 'trBpNo', label: 'BP / TR', width: 130 },
  { key: 'customerName', label: 'Customer', width: 165 },
  { key: 'projectName', label: 'Project', width: 150 },
  { key: 'status', label: 'Status', width: 110 },
  { key: 'mobileNo', label: 'Mobile', width: 120 },
  { key: 'fullAddress', label: 'Address', width: 210 },
];
