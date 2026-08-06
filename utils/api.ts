// BuildFlow API utility
// Uses mock data for MVP — swap API_BASE and remove mock logic to connect to real backend

import {
  MOCK_CUSTOMERS,
  MOCK_ESTIMATES,
  MOCK_JOBS,
  MOCK_JOB_DETAILS,
  MOCK_INVOICES,
  MOCK_INVOICE_DETAILS,
  MOCK_LINE_ITEMS,
  Customer,
  CustomerDetail,
  Estimate,
  EstimateDetail,
  Job,
  JobDetail,
  JobNote,
  JobPhoto,
  TimeEntry,
  Invoice,
  InvoiceDetail,
  DashboardData,
  LineItem,
  Payment,
} from './mockData';

export type {
  Customer,
  CustomerDetail,
  Estimate,
  EstimateDetail,
  Job,
  JobDetail,
  JobNote,
  JobPhoto,
  TimeEntry,
  Invoice,
  InvoiceDetail,
  DashboardData,
  LineItem,
  Payment,
};

// In-memory store for mutations
let customers = [...MOCK_CUSTOMERS];
let estimates = [...MOCK_ESTIMATES];
let jobs = [...MOCK_JOBS];
let jobDetails: Record<string, JobDetail> = { ...MOCK_JOB_DETAILS };
let invoices = [...MOCK_INVOICES];
let invoiceDetails: Record<string, InvoiceDetail> = { ...MOCK_INVOICE_DETAILS };

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const randomDelay = () => delay(300 + Math.random() * 200);

function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

// ─── Account Deletion ─────────────────────────────────────────────────────────

export async function deleteAllData(): Promise<void> {
  console.log('[API] DELETE /api/account — wiping all local user data');
  await randomDelay();
  customers = [];
  estimates = [];
  jobs = [];
  jobDetails = {};
  invoices = [];
  invoiceDetails = {};
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export async function getDashboard(): Promise<DashboardData> {
  console.log('[API] GET /api/dashboard');
  await randomDelay();
  const today = new Date().toISOString().split('T')[0];
  const todaysJobs = jobs.filter(j => j.scheduled_date === today && j.status !== 'cancelled');
  const openEstimates = estimates.filter(e => e.status === 'draft' || e.status === 'sent');
  const outstandingInvoices = invoices.filter(i => i.status === 'sent' || i.status === 'overdue');
  const paidThisMonth = invoices.filter(i => {
    if (i.status !== 'paid') return false;
    const created = new Date(i.created_at);
    const now = new Date();
    return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
  });
  const revenueThisMonth = paidThisMonth.reduce((sum, inv) => sum + inv.amount_paid, 0);
  const totalOutstanding = outstandingInvoices.reduce((sum, inv) => sum + inv.balance_due, 0);
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const jobsThisWeek = jobs.filter(j => {
    const d = new Date(j.scheduled_date);
    return d >= weekStart && d <= weekEnd && j.status !== 'cancelled';
  }).length;
  return { todays_jobs: todaysJobs, open_estimates: openEstimates, outstanding_invoices: outstandingInvoices, revenue_this_month: revenueThisMonth, total_outstanding: totalOutstanding, jobs_this_week: jobsThisWeek };
}

// ─── Customers ────────────────────────────────────────────────────────────────

export async function listCustomers(): Promise<Customer[]> {
  console.log('[API] GET /api/customers');
  await randomDelay();
  return [...customers];
}

export async function getCustomer(id: string): Promise<CustomerDetail> {
  console.log(`[API] GET /api/customers/${id}`);
  await randomDelay();
  const customer = customers.find(c => c.id === id);
  if (!customer) throw new Error('Customer not found');
  return {
    ...customer,
    estimates: estimates.filter(e => e.customer_id === id),
    jobs: jobs.filter(j => j.customer_id === id),
    invoices: invoices.filter(i => i.customer_id === id),
  };
}

export async function createCustomer(data: { name: string; phone: string; email: string; address: string; notes?: string }): Promise<Customer> {
  console.log('[API] POST /api/customers', data);
  await randomDelay();
  const newCustomer: Customer = { id: generateId(), ...data, created_at: new Date().toISOString() };
  customers = [...customers, newCustomer];
  return newCustomer;
}

export async function updateCustomer(id: string, data: Partial<Customer>): Promise<Customer> {
  console.log(`[API] PUT /api/customers/${id}`, data);
  await randomDelay();
  customers = customers.map(c => c.id === id ? { ...c, ...data } : c);
  return customers.find(c => c.id === id)!;
}

// ─── Estimates ────────────────────────────────────────────────────────────────

export async function listEstimates(): Promise<Estimate[]> {
  console.log('[API] GET /api/estimates');
  await randomDelay();
  return [...estimates];
}

export async function getEstimate(id: string): Promise<EstimateDetail> {
  console.log(`[API] GET /api/estimates/${id}`);
  await randomDelay();
  const estimate = estimates.find(e => e.id === id);
  if (!estimate) throw new Error('Estimate not found');
  return { ...estimate, line_items: MOCK_LINE_ITEMS[id] || [] };
}

export async function createEstimate(data: { customer_id: string; title: string; description?: string; line_items: Omit<LineItem, 'id' | 'total'>[]; valid_until?: string }): Promise<Estimate> {
  console.log('[API] POST /api/estimates', data);
  await randomDelay();
  const customer = customers.find(c => c.id === data.customer_id);
  const lineItems: LineItem[] = data.line_items.map(li => ({ ...li, id: generateId(), total: li.quantity * li.unit_price }));
  const total = lineItems.reduce((sum, li) => sum + li.total, 0);
  const newEstimate: Estimate = {
    id: generateId(),
    customer_id: data.customer_id,
    title: data.title,
    description: data.description,
    status: 'draft',
    total,
    valid_until: data.valid_until,
    created_at: new Date().toISOString(),
    customer: customer ? { id: customer.id, name: customer.name } : undefined,
  };
  estimates = [...estimates, newEstimate];
  MOCK_LINE_ITEMS[newEstimate.id] = lineItems;
  return newEstimate;
}

export async function sendEstimate(id: string): Promise<Estimate> {
  console.log(`[API] POST /api/estimates/${id}/send`);
  await randomDelay();
  estimates = estimates.map(e => e.id === id ? { ...e, status: 'sent' as const } : e);
  return estimates.find(e => e.id === id)!;
}

export async function approveEstimate(id: string): Promise<Estimate> {
  console.log(`[API] POST /api/estimates/${id}/approve`);
  await randomDelay();
  estimates = estimates.map(e => e.id === id ? { ...e, status: 'approved' as const } : e);
  return estimates.find(e => e.id === id)!;
}

// ─── Jobs ─────────────────────────────────────────────────────────────────────

export async function listJobs(date?: string): Promise<Job[]> {
  console.log(`[API] GET /api/jobs${date ? `?date=${date}` : ''}`);
  await randomDelay();
  if (date) return jobs.filter(j => j.scheduled_date === date);
  return [...jobs];
}

export async function getJob(id: string): Promise<JobDetail> {
  console.log(`[API] GET /api/jobs/${id}`);
  await randomDelay();
  const detail = jobDetails[id];
  if (!detail) {
    const job = jobs.find(j => j.id === id);
    if (!job) throw new Error('Job not found');
    return { ...job, notes: [], time_entries: [], photos: [] };
  }
  return { ...detail };
}

export async function createJob(data: { customer_id: string; title: string; scheduled_date: string; scheduled_time?: string; description?: string; estimate_id?: string; crew_notes?: string }): Promise<Job> {
  console.log('[API] POST /api/jobs', data);
  await randomDelay();
  const customer = customers.find(c => c.id === data.customer_id);
  const newJob: Job = {
    id: generateId(),
    ...data,
    status: 'scheduled',
    created_at: new Date().toISOString(),
    customer: customer ? { id: customer.id, name: customer.name, address: customer.address } : undefined,
  };
  jobs = [...jobs, newJob];
  jobDetails[newJob.id] = { ...newJob, notes: [], time_entries: [], photos: [] };
  return newJob;
}

export async function updateJobStatus(id: string, status: Job['status']): Promise<Job> {
  console.log(`[API] PUT /api/jobs/${id} status=${status}`);
  await randomDelay();
  jobs = jobs.map(j => j.id === id ? { ...j, status } : j);
  if (jobDetails[id]) jobDetails[id] = { ...jobDetails[id], status };
  return jobs.find(j => j.id === id)!;
}

export async function addJobNote(id: string, content: string): Promise<JobNote> {
  console.log(`[API] POST /api/jobs/${id}/notes`, { content });
  await randomDelay();
  const note: JobNote = { id: generateId(), job_id: id, content, created_at: new Date().toISOString() };
  if (jobDetails[id]) jobDetails[id] = { ...jobDetails[id], notes: [...jobDetails[id].notes, note] };
  return note;
}

export async function addTimeEntry(id: string, data: { worker_name: string; hours: number; date: string; notes?: string }): Promise<TimeEntry> {
  console.log(`[API] POST /api/jobs/${id}/time-entries`, data);
  await randomDelay();
  const entry: TimeEntry = { id: generateId(), job_id: id, ...data, created_at: new Date().toISOString() };
  if (jobDetails[id]) jobDetails[id] = { ...jobDetails[id], time_entries: [...jobDetails[id].time_entries, entry] };
  return entry;
}

// ─── Invoices ─────────────────────────────────────────────────────────────────

export async function listInvoices(): Promise<Invoice[]> {
  console.log('[API] GET /api/invoices');
  await randomDelay();
  return [...invoices];
}

export async function getInvoice(id: string): Promise<InvoiceDetail> {
  console.log(`[API] GET /api/invoices/${id}`);
  await randomDelay();
  const detail = invoiceDetails[id];
  if (!detail) {
    const invoice = invoices.find(i => i.id === id);
    if (!invoice) throw new Error('Invoice not found');
    return { ...invoice, line_items: [], payments: [] };
  }
  return { ...detail };
}

export async function createInvoice(data: { customer_id: string; job_id?: string; estimate_id?: string; line_items: Omit<LineItem, 'id' | 'total'>[]; due_date?: string; notes?: string }): Promise<Invoice> {
  console.log('[API] POST /api/invoices', data);
  await randomDelay();
  const customer = customers.find(c => c.id === data.customer_id);
  const lineItems: LineItem[] = data.line_items.map(li => ({ ...li, id: generateId(), total: li.quantity * li.unit_price }));
  const total = lineItems.reduce((sum, li) => sum + li.total, 0);
  const newInvoice: Invoice = {
    id: generateId(),
    customer_id: data.customer_id,
    job_id: data.job_id,
    estimate_id: data.estimate_id,
    status: 'draft',
    total,
    amount_paid: 0,
    balance_due: total,
    due_date: data.due_date,
    notes: data.notes,
    created_at: new Date().toISOString(),
    customer: customer ? { id: customer.id, name: customer.name } : undefined,
  };
  invoices = [...invoices, newInvoice];
  invoiceDetails[newInvoice.id] = { ...newInvoice, line_items: lineItems, payments: [] };
  return newInvoice;
}

export async function sendInvoice(id: string): Promise<Invoice> {
  console.log(`[API] POST /api/invoices/${id}/send`);
  await randomDelay();
  invoices = invoices.map(i => i.id === id ? { ...i, status: 'sent' as const } : i);
  if (invoiceDetails[id]) invoiceDetails[id] = { ...invoiceDetails[id], status: 'sent' };
  return invoices.find(i => i.id === id)!;
}

export async function recordPayment(id: string, data: { amount: number; payment_method: Payment['payment_method']; payment_date?: string; notes?: string }): Promise<InvoiceDetail> {
  console.log(`[API] POST /api/invoices/${id}/mark-paid`, data);
  await randomDelay();
  const invoice = invoices.find(i => i.id === id);
  if (!invoice) throw new Error('Invoice not found');
  const payment: Payment = {
    id: generateId(),
    invoice_id: id,
    amount: data.amount,
    payment_method: data.payment_method,
    payment_date: data.payment_date || new Date().toISOString().split('T')[0],
    notes: data.notes,
    created_at: new Date().toISOString(),
  };
  const newAmountPaid = invoice.amount_paid + data.amount;
  const newBalanceDue = Math.max(0, invoice.total - newAmountPaid);
  const newStatus: Invoice['status'] = newBalanceDue === 0 ? 'paid' : invoice.status;
  invoices = invoices.map(i => i.id === id ? { ...i, amount_paid: newAmountPaid, balance_due: newBalanceDue, status: newStatus } : i);
  if (invoiceDetails[id]) {
    invoiceDetails[id] = {
      ...invoiceDetails[id],
      amount_paid: newAmountPaid,
      balance_due: newBalanceDue,
      status: newStatus,
      payments: [...invoiceDetails[id].payments, payment],
    };
  }
  return invoiceDetails[id];
}
