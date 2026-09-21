// BuildFlow data layer
//
// Every record is stored on this device by utils/localDb.ts. There is no
// server, no account, and no network call in this file. A contractor's
// customer list and invoice history never leave their phone.
//
// The exported function signatures are unchanged from the previous
// server-backed version, so screens did not need to be modified.

// 'import type' matters: everything taken from mockData here is a TYPE, not a
// value. Saying so lets the compiler and the test runner erase the import
// entirely instead of looking for runtime exports that do not exist.
import type {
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
import { getDb, mutate, resetDb, savePhoto, generateId, type Db } from './localDb';

export type {
  Customer, CustomerDetail, Estimate, EstimateDetail, Job, JobDetail,
  JobNote, JobPhoto, TimeEntry, Invoice, InvoiceDetail, DashboardData,
  LineItem, Payment,
};

const today = () => new Date().toISOString().split('T')[0];
const now = () => new Date().toISOString();

function notFound(what: string, id: string): Error {
  return new Error(`${what} ${id} not found`);
}

/** Attaches the { id, name } customer stub the list screens render. */
function withCustomer<T extends { customer_id: string }>(
  row: T,
  db: Db,
): T & { customer?: { id: string; name: string } } {
  const c = db.customers.find((x) => x.id === row.customer_id);
  return { ...row, customer: c ? { id: c.id, name: c.name } : undefined };
}

/** Jobs additionally render the customer's address on the schedule screen. */
function withJobCustomer(row: Job, db: Db): Job {
  const c = db.customers.find((x) => x.id === row.customer_id);
  return { ...row, customer: c ? { id: c.id, name: c.name, address: c.address } : undefined };
}

const byNewest = (a: { created_at: string }, b: { created_at: string }) =>
  b.created_at.localeCompare(a.created_at);

// ─── Account Deletion ─────────────────────────────────────────────────────────

export async function deleteAllData(): Promise<void> {
  console.log('[API] wiping all local data');
  await resetDb();
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export async function getDashboard(): Promise<DashboardData> {
  const [jobs, estimates, invoices] = await Promise.all([
    listJobs(),
    listEstimates(),
    listInvoices(),
  ]);
  const t = today();
  const todaysJobs = jobs.filter((j) => j.scheduled_date === t && j.status !== 'cancelled');
  const openEstimates = estimates.filter((e) => e.status === 'draft' || e.status === 'sent');
  const outstandingInvoices = invoices.filter((i) => i.status === 'sent' || i.status === 'overdue');
  const paidThisMonth = invoices.filter((i) => {
    if (i.status !== 'paid') return false;
    const created = new Date(i.created_at);
    const n = new Date();
    return created.getMonth() === n.getMonth() && created.getFullYear() === n.getFullYear();
  });
  const revenueThisMonth = paidThisMonth.reduce((sum, inv) => sum + inv.amount_paid, 0);
  const totalOutstanding = outstandingInvoices.reduce((sum, inv) => sum + inv.balance_due, 0);
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const jobsThisWeek = jobs.filter((j) => {
    const d = new Date(j.scheduled_date);
    return d >= weekStart && d <= weekEnd && j.status !== 'cancelled';
  }).length;
  return {
    todays_jobs: todaysJobs,
    open_estimates: openEstimates,
    outstanding_invoices: outstandingInvoices,
    revenue_this_month: revenueThisMonth,
    total_outstanding: totalOutstanding,
    jobs_this_week: jobsThisWeek,
  };
}

// ─── Customers ────────────────────────────────────────────────────────────────

export async function listCustomers(): Promise<Customer[]> {
  const db = await getDb();
  return [...db.customers].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getCustomer(id: string): Promise<CustomerDetail> {
  const db = await getDb();
  const customer = db.customers.find((c) => c.id === id);
  if (!customer) throw notFound('Customer', id);
  return {
    ...customer,
    estimates: db.estimates.filter((e) => e.customer_id === id).map((e) => withCustomer(e, db)).sort(byNewest),
    jobs: db.jobs.filter((j) => j.customer_id === id).map((j) => withJobCustomer(j, db)).sort(byNewest),
    invoices: db.invoices.filter((i) => i.customer_id === id).map((i) => withCustomer(i, db)).sort(byNewest),
  };
}

export async function createCustomer(data: {
  name: string; phone: string; email: string; address: string; notes?: string;
}): Promise<Customer> {
  return mutate((db) => {
    const customer: Customer = { id: generateId(), created_at: now(), ...data };
    db.customers.push(customer);
    return customer;
  });
}

export async function updateCustomer(id: string, data: Partial<Customer>): Promise<Customer> {
  return mutate((db) => {
    const i = db.customers.findIndex((c) => c.id === id);
    if (i === -1) throw notFound('Customer', id);
    // id and created_at are immutable regardless of what the caller passes.
    const { id: _ignoredId, created_at: _ignoredCreated, ...patch } = data;
    db.customers[i] = { ...db.customers[i], ...patch };
    return db.customers[i];
  });
}

// ─── Estimates ────────────────────────────────────────────────────────────────

export async function listEstimates(): Promise<Estimate[]> {
  const db = await getDb();
  return db.estimates.map((e) => withCustomer(e, db)).sort(byNewest);
}

export async function getEstimate(id: string): Promise<EstimateDetail> {
  const db = await getDb();
  const estimate = db.estimates.find((e) => e.id === id);
  if (!estimate) throw notFound('Estimate', id);
  return {
    ...withCustomer(estimate, db),
    line_items: db.estimate_line_items
      .filter((li) => li.estimate_id === id)
      .map(({ estimate_id: _drop, ...li }) => li),
  };
}

export async function createEstimate(data: {
  customer_id: string; title: string; description?: string;
  line_items: Omit<LineItem, 'id' | 'total'>[]; valid_until?: string;
}): Promise<Estimate> {
  return mutate((db) => {
    const estimateId = generateId();
    const items = data.line_items.map((li) => ({
      ...li,
      id: generateId(),
      total: li.quantity * li.unit_price,
      estimate_id: estimateId,
    }));
    const estimate: Estimate = {
      id: estimateId,
      customer_id: data.customer_id,
      title: data.title,
      description: data.description,
      status: 'draft',
      total: items.reduce((sum, li) => sum + li.total, 0),
      valid_until: data.valid_until,
      created_at: now(),
    };
    db.estimates.push(estimate);
    db.estimate_line_items.push(...items);
    return withCustomer(estimate, db);
  });
}

function setEstimateStatus(id: string, status: Estimate['status']): Promise<Estimate> {
  return mutate((db) => {
    const i = db.estimates.findIndex((e) => e.id === id);
    if (i === -1) throw notFound('Estimate', id);
    // Stamp WHEN the status changed, not just that it did. "Sent last Tuesday"
    // is the thing you need three weeks later; the status alone never says it.
    const stamped = { ...db.estimates[i], status };
    if (status === 'sent' && !stamped.sent_at) stamped.sent_at = now();
    if (status === 'approved' && !stamped.approved_at) stamped.approved_at = now();
    db.estimates[i] = stamped;
    return withCustomer(db.estimates[i], db);
  });
}

export async function sendEstimate(id: string): Promise<Estimate> {
  return setEstimateStatus(id, 'sent');
}

export async function approveEstimate(id: string): Promise<Estimate> {
  return setEstimateStatus(id, 'approved');
}

// ─── Jobs ─────────────────────────────────────────────────────────────────────

export async function listJobs(date?: string): Promise<Job[]> {
  const db = await getDb();
  return db.jobs
    .filter((j) => (date ? j.scheduled_date === date : true))
    .map((j) => withJobCustomer(j, db))
    .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
}

export async function getJob(id: string): Promise<JobDetail> {
  const db = await getDb();
  const job = db.jobs.find((j) => j.id === id);
  if (!job) throw notFound('Job', id);
  return {
    ...withJobCustomer(job, db),
    notes: db.job_notes.filter((n) => n.job_id === id).sort(byNewest),
    time_entries: db.time_entries.filter((t) => t.job_id === id).sort(byNewest),
    photos: db.job_photos.filter((p) => p.job_id === id).sort(byNewest),
  };
}

export async function createJob(data: {
  customer_id: string; title: string; scheduled_date: string; scheduled_time?: string;
  description?: string; estimate_id?: string; crew_notes?: string;
}): Promise<Job> {
  return mutate((db) => {
    const job: Job = { id: generateId(), status: 'scheduled', created_at: now(), ...data };
    db.jobs.push(job);
    return withJobCustomer(job, db);
  });
}

export async function updateJobStatus(id: string, status: Job['status']): Promise<Job> {
  return mutate((db) => {
    const i = db.jobs.findIndex((j) => j.id === id);
    if (i === -1) throw notFound('Job', id);
    // The scheduled date is a plan. These two are what actually happened.
    const stamped = { ...db.jobs[i], status };
    if (status === 'in_progress' && !stamped.started_at) stamped.started_at = now();
    if (status === 'completed' && !stamped.completed_at) stamped.completed_at = now();
    db.jobs[i] = stamped;
    return withJobCustomer(db.jobs[i], db);
  });
}

export async function addJobNote(id: string, content: string): Promise<JobNote> {
  return mutate((db) => {
    if (!db.jobs.some((j) => j.id === id)) throw notFound('Job', id);
    const note: JobNote = { id: generateId(), job_id: id, content, created_at: now() };
    db.job_notes.push(note);
    return note;
  });
}

export async function addTimeEntry(
  id: string,
  data: { worker_name: string; hours: number; date: string; notes?: string },
): Promise<TimeEntry> {
  return mutate((db) => {
    if (!db.jobs.some((j) => j.id === id)) throw notFound('Job', id);
    const entry: TimeEntry = { id: generateId(), job_id: id, created_at: now(), ...data };
    db.time_entries.push(entry);
    return entry;
  });
}

export async function addJobPhoto(
  id: string,
  data: { base64: string; contentType: string; type: JobPhoto['type']; caption?: string },
): Promise<JobPhoto> {
  const db = await getDb();
  if (!db.jobs.some((j) => j.id === id)) throw notFound('Job', id);
  // The image is written to disk before the record is created, so a failed
  // write never leaves a photo row pointing at a file that does not exist.
  const photoId = generateId();
  const url = await savePhoto(photoId, data.base64, data.contentType);
  return mutate((d) => {
    const photo: JobPhoto = {
      id: photoId,
      job_id: id,
      url,
      type: data.type,
      caption: data.caption,
      created_at: now(),
    };
    d.job_photos.push(photo);
    return photo;
  });
}

// ─── Invoices ─────────────────────────────────────────────────────────────────

/** An unpaid invoice past its due date reads as overdue without a background job. */
function applyOverdue(inv: Invoice): Invoice {
  if (inv.status === 'sent' && inv.due_date && inv.due_date < today()) {
    return { ...inv, status: 'overdue' };
  }
  return inv;
}

export async function listInvoices(): Promise<Invoice[]> {
  const db = await getDb();
  return db.invoices.map((i) => applyOverdue(withCustomer(i, db))).sort(byNewest);
}

export async function getInvoice(id: string): Promise<InvoiceDetail> {
  const db = await getDb();
  const invoice = db.invoices.find((i) => i.id === id);
  if (!invoice) throw notFound('Invoice', id);
  return {
    ...applyOverdue(withCustomer(invoice, db)),
    line_items: db.invoice_line_items
      .filter((li) => li.invoice_id === id)
      .map(({ invoice_id: _drop, ...li }) => li),
    payments: db.payments.filter((p) => p.invoice_id === id).sort(byNewest),
  };
}

export async function createInvoice(data: {
  customer_id: string; job_id?: string; estimate_id?: string;
  line_items: Omit<LineItem, 'id' | 'total'>[]; due_date?: string; notes?: string;
}): Promise<Invoice> {
  return mutate((db) => {
    const invoiceId = generateId();
    const items = data.line_items.map((li) => ({
      ...li,
      id: generateId(),
      total: li.quantity * li.unit_price,
      invoice_id: invoiceId,
    }));
    const total = items.reduce((sum, li) => sum + li.total, 0);
    const invoice: Invoice = {
      id: invoiceId,
      customer_id: data.customer_id,
      job_id: data.job_id,
      estimate_id: data.estimate_id,
      status: 'draft',
      total,
      amount_paid: 0,
      balance_due: total,
      due_date: data.due_date,
      notes: data.notes,
      created_at: now(),
    };
    db.invoices.push(invoice);
    db.invoice_line_items.push(...items);
    return withCustomer(invoice, db);
  });
}

export async function sendInvoice(id: string): Promise<Invoice> {
  return mutate((db) => {
    const i = db.invoices.findIndex((x) => x.id === id);
    if (i === -1) throw notFound('Invoice', id);
    db.invoices[i] = {
      ...db.invoices[i],
      status: 'sent',
      sent_at: db.invoices[i].sent_at || now(),
    };
    return withCustomer(db.invoices[i], db);
  });
}

export async function recordPayment(
  id: string,
  data: { amount: number; payment_method: Payment['payment_method']; payment_date?: string; notes?: string },
): Promise<InvoiceDetail> {
  await mutate((db) => {
    const i = db.invoices.findIndex((x) => x.id === id);
    if (i === -1) throw notFound('Invoice', id);
    const payment: Payment = {
      id: generateId(),
      invoice_id: id,
      amount: data.amount,
      payment_method: data.payment_method,
      payment_date: data.payment_date || today(),
      notes: data.notes,
      created_at: now(),
    };
    db.payments.push(payment);

    const inv = db.invoices[i];
    const amountPaid = inv.amount_paid + data.amount;
    const balanceDue = Math.max(0, inv.total - amountPaid);
    db.invoices[i] = {
      ...inv,
      amount_paid: amountPaid,
      balance_due: balanceDue,
      // Once settled the invoice is paid and stops ageing into overdue.
      status: balanceDue === 0 ? 'paid' : inv.status,
      // The date it actually got paid in full. Partial payments do not set it,
      // and it is never overwritten by a later correction.
      paid_at: balanceDue === 0 ? inv.paid_at || now() : inv.paid_at,
    };
  });
  return getInvoice(id);
}


// Re-exported so tests touch exactly one instance of the storage module.
// Importing utils/localDb directly from a test can load a second copy, whose
// cache is not the one this file reads through.
export { __dropCacheForTests, __writeRawForTests } from './localDb';
