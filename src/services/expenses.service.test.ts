import { buildExpenseFormData, buildExpenseListQuery, mapExpense, type BackendPayment, type ExpenseInput } from './expenses.service';

describe('buildExpenseListQuery', () => {
  it('omits every param when nothing is filtered', () => {
    expect(buildExpenseListQuery({}).toString()).toBe('');
  });

  it('carries search, category, and date range through unchanged', () => {
    const query = buildExpenseListQuery({
      search: 'cement',
      category: 'material_expense',
      from: '2026-01-01',
      to: '2026-01-31',
    });
    expect(query.get('search')).toBe('cement');
    expect(query.get('category')).toBe('material_expense');
    expect(query.get('from')).toBe('2026-01-01');
    expect(query.get('to')).toBe('2026-01-31');
  });

  it('joins a multi-select column-filter checkbox into one comma-separated value', () => {
    const query = buildExpenseListQuery({ columnFilters: { status: ['submitted', 'approved'] } });
    expect(query.get('status')).toBe('submitted,approved');
  });

  it('sends every active column filter, each under its own column name', () => {
    const query = buildExpenseListQuery({
      columnFilters: {
        paidTo: ['Ramesh Traders'],
        purpose: ['Cement', 'Bricks'],
        status: ['draft'],
      },
    });
    expect(query.get('paidTo')).toBe('Ramesh Traders');
    expect(query.get('purpose')).toBe('Cement,Bricks');
    expect(query.get('status')).toBe('draft');
  });

  it('omits a column filter key whose value list is empty', () => {
    const query = buildExpenseListQuery({ columnFilters: { status: [] } });
    expect(query.has('status')).toBe(false);
  });

  it('does not send category through the generic column-filter path', () => {
    const query = buildExpenseListQuery({ category: 'rent', columnFilters: { status: ['draft'] } });
    expect(query.get('category')).toBe('rent');
    expect(query.getAll('category')).toHaveLength(1);
  });
});


const basePayment: BackendPayment = {
  id: 'p1',
  category: 'plumber_payment',
  paidTo: null,
  plumberId: null,
  customerId: null,
  amount: '100',
  paymentDate: '2026-11-28T00:00:00.000Z',
  mode: 'Cash',
  status: 'draft',
  purpose: null,
  remarks: null,
};

describe('mapExpense', () => {
  it('uses the saved name and flags a deleted customer', () => {
    const row = mapExpense({ ...basePayment, customerNameSnapshot: 'Ram Das' });
    expect(row.customerName).toBe('Ram Das');
    expect(row.customerDeleted).toBe(true);
  });

  it('keeps the live customer name and the project', () => {
    const row = mapExpense({ ...basePayment, customerId: 'c1', customerName: 'Sita', projectId: 'pr1', projectName: 'EOI' });
    expect(row.customerDeleted).toBe(false);
    expect(row.projectId).toBe('pr1');
    expect(row.projectName).toBe('EOI');
  });
});

describe('buildExpenseFormData', () => {
  const input: ExpenseInput = {
    category: 'other_expense',
    purpose: 'Tea',
    paidTo: 'Shop',
    plumberId: '',
    customerId: '',
    projectId: '',
    amount: '50',
    date: '2026-11-28',
    paymentMode: 'Cash',
    status: 'draft',
    remarks: '',
    evidence: [],
  };

  it('sends the project when one is chosen', () => {
    expect(buildExpenseFormData({ ...input, projectId: 'pr1' }).get('projectId')).toBe('pr1');
  });

  it('sends an empty project for general / office expenses (clears an old project on edit)', () => {
    expect(buildExpenseFormData(input).get('projectId')).toBe('');
  });
});
