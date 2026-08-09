// BuildFlow API utility
// Customers are backed by Supabase; other entities still use in-memory mock data pending rewrite.

import { supabase } from './supabase';
import { toByteArray } from 'base64-js';
import {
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

// ─── Supabase Helpers ─────────────────────────────────────────────────────────

async function getBusinessId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('User not authenticated');
  const { data, error } = await supabase
    .from('profiles')
    .select('business_id')
    .eq('id', user.id)
    .single();
  if (error || !data?.business_id) throw new Error('Business ID not found');
  return data.business_id;
}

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

// In-memory store for mutations (estimates, jobs, invoices still use mock data pending rewrite)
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

function toByteArray(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// ─── Account Deletion ─────────────────────────────────────────────────────────

export async function deleteAllData(): Promise<void> {
  console.log('[API] DELETE /api/account — wiping all local user data');
  await randomDelay();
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
  const businessId = await getBusinessId();
  const { data, error } = await supabase
    .from('customers')
    .select('id, name, phone, email, address, notes, created_at')
    .eq('business_id', businessId);
  if (error) throw error;
  return data || [];
}

export async function getCustomer(id: string): Promise<CustomerDetail> {
  console.log(`[API] GET /api/customers/${id}`);
  await randomDelay();
  const businessId = await getBusinessId();
  const { data: customer, error } = await supabase
    .from('customers')
    .select('id, name, phone, email, address, notes, created_at')
    .eq('business_id', businessId)
    .eq('id', id)
    .single();
  if (error || !customer) throw new Error('Customer not found');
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
  const businessId = await getBusinessId();
  const customerId = generateId();
  const { data: newCustomer, error } = await supabase
    .from('customers')
    .insert({
      id: customerId,
      business_id: businessId,
      ...data,
      created_at: new Date().toISOString(),
    })
    .select('id, name, phone, email, address, notes, created_at')
    .single();
  if (error) throw error;
  return newCustomer;
}

export async function updateCustomer(id: string, data: Partial<Customer>): Promise<Customer> {
  console.log(`[API] PUT /api/customers/${id}`, data);
  await randomDelay();
  const businessId = await getBusinessId();
  const { data: updated, error } = await supabase
    .from('customers')
    .update(data)
    .eq('business_id', businessId)
    .eq('id', id)
    .select('id, name, phone, email, address, notes, created_at')
    .single();
  if (error) throw error;
  return updated;
}

// ─── Estimates ────────────────────────────────────────────────────────────────

export async function listEstimates(): Promise<Estimate[]> {
  console.log('[API] GET /api/estimates');
  const businessId = await getBusinessId();
  const { data, error } = await supabase
    .from('estimates')
    .select('*, customer:customers(id, name)')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Estimate[];
}

export async function getEstimate(id: string): Promise<EstimateDetail> {
  console.log(`[API] GET /api/estimates/${id}`);
  const businessId = await getBusinessId();
  const { data: estimate, error } = await supabase
    .from('estimates')
    .select('*, customer:customers(id, name)')
    .eq('business_id', businessId)
    .eq('id', id)
    .single();
  if (error || !estimate) throw new Error('Estimate not found');
  const { data: lineItems, error: liError } = await supabase
    .from('estimate_line_items')
    .select('id, description, quantity, unit_price, total, type')
    .eq('estimate_id', id);
  if (liError) throw liError;
  return { ...(estimate as Estimate), line_items: (lineItems || []) as LineItem[] };
}

export async function createEstimate(data: { customer_id: string; title: string; description?: string; line_items: Omit<LineItem, 'id' | 'total'>[]; valid_until?: string }): Promise<Estimate> {
  console.log('[API] POST /api/estimates', data);
  const businessId = await getBusinessId();
  const { data: customer } = await supabase
    .from('customers')
    .select('id, name')
    .eq('business_id', businessId)
    .eq('id', data.customer_id)
    .single();

  const lineItemsInput = data.line_items.map(li => ({ ...li, total: li.quantity * li.unit_price }));
  const total = lineItemsInput.reduce((sum, li) => sum + li.total, 0);

  const { data: newEstimate, error } = await supabase
    .from('estimates')
    .insert({
      business_id: businessId,
      customer_id: data.customer_id,
      title: data.title,
      description: data.description,
      status: 'draft',
      total,
      valid_until: data.valid_until,
    })
    .select()
    .single();
  if (error) throw error;

  if (lineItemsInput.length > 0) {
    const { error: liError } = await supabase
      .from('estimate_line_items')
      .insert(lineItemsInput.map(li => ({
        business_id: businessId,
        estimate_id: newEstimate.id,
        description: li.description,
        quantity: li.quantity,
        unit_price: li.unit_price,
        total: li.total,
        type: li.type,
      })));
    if (liError) throw liError;
  }

  return { ...(newEstimate as Estimate), customer: customer ? { id: customer.id, name: customer.name } : undefined };
}

export async function sendEstimate(id: string): Promise<Estimate> {
  console.log(`[API] POST /api/estimates/${id}/send`);
  const businessId = await getBusinessId();
  const { data, error } = await supabase
    .from('estimates')
    .update({ status: 'sent' })
    .eq('business_id', businessId)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as Estimate;
}

export async function approveEstimate(id: string): Promise<Estimate> {
  console.log(`[API] POST /api/estimates/${id}/approve`);
  const businessId = await getBusinessId();
  const { data, error } = await supabase
    .from('estimates')
    .update({ status: 'approved' })
    .eq('business_id', businessId)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as Estimate;
}

// ─── Jobs ─────────────────────────────────────────────────────────────────────

export async function listJobs(date?: string): Promise<Job[]> {
  console.log(`[API] GET /api/jobs${date ? `?date=${date}` : ''}`);
  const businessId = await getBusinessId();
  let query = supabase
    .from('jobs')
    .select('*, customer:customers(id, name, address)')
    .eq('business_id', businessId)
    .order('scheduled_date', { ascending: true });
  if (date) query = query.eq('scheduled_date', date);
  const { data, error } = await query;
  if (error) throw error;
  return data as Job[];
}

export async function getJob(id: string): Promise<JobDetail> {
  console.log(`[API] GET /api/jobs/${id}`);
  const businessId = await getBusinessId();
  const { data: job, error } = await supabase
    .from('jobs')
    .select('*, customer:customers(id, name, address)')
    .eq('business_id', businessId)
    .eq('id', id)
    .single();
  if (error) throw error;
  const [{ data: notes }, { data: time_entries }, { data: photos }] = await Promise.all([
    supabase.from('job_notes').select('*').eq('job_id', id).order('created_at', { ascending: true }),
    supabase.from('time_entries').select('*').eq('job_id', id).order('created_at', { ascending: true }),
    supabase.from('job_photos').select('*').eq('job_id', id).order('created_at', { ascending: true }),
  ]);
  return { ...(job as Job), notes: notes ?? [], time_entries: time_entries ?? [], photos: photos ?? [] };
}

export async function createJob(data: { customer_id: string; title: string; scheduled_date: string; scheduled_time?: string; description?: string; estimate_id?: string; crew_notes?: string }): Promise<Job> {
  console.log('[API] POST /api/jobs', data);
  const businessId = await getBusinessId();
  const { data: newJob, error } = await supabase
    .from('jobs')
    .insert({ business_id: businessId, ...data })
    .select('*, customer:customers(id, name, address)')
    .single();
  if (error) throw error;
  return newJob as Job;
}

export async function updateJobStatus(id: string, status: Job['status']): Promise<Job> {
  console.log(`[API] PUT /api/jobs/${id} status=${status}`);
  const businessId = await getBusinessId();
  const { data, error } = await supabase
    .from('jobs')
    .update({ status })
    .eq('business_id', businessId)
    .eq('id', id)
    .select('*, customer:customers(id, name, address)')
    .single();
  if (error) throw error;
  return data as Job;
}

export async function addJobNote(id: string, content: string): Promise<JobNote> {
  console.log(`[API] POST /api/jobs/${id}/notes`, { content });
  const businessId = await getBusinessId();
  const { data, error } = await supabase
    .from('job_notes')
    .insert({ business_id: businessId, job_id: id, content })
    .select()
    .single();
  if (error) throw error;
  return data as JobNote;
}

export async function addTimeEntry(id: string, data: { worker_name: string; hours: number; date: string; notes?: string }): Promise<TimeEntry> {
  console.log(`[API] POST /api/jobs/${id}/time-entries`, data);
  const businessId = await getBusinessId();
  const { data: entry, error } = await supabase
    .from('time_entries')
    .insert({ business_id: businessId, job_id: id, ...data })
    .select()
    .single();
  if (error) throw error;
  return entry as TimeEntry;
}

export async function addJobPhoto(id: string, data: { base64: string; contentType: string; type: JobPhoto['type']; caption?: string }): Promise<JobPhoto> {
  console.log(`[API] POST /api/jobs/${id}/photos`, { type: data.type });
  const businessId = await getBusinessId();
  const bytes = toByteArray(data.base64);
  const ext = data.contentType.split('/')[1] || 'jpg';
  const path = `${businessId}/${id}/${generateId()}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from('job-photos')
    .upload(path, bytes, { contentType: data.contentType });
  if (uploadError) throw uploadError;
  const { data: { publicUrl } } = supabase.storage.from('job-photos').getPublicUrl(path);
  const { data: photo, error } = await supabase
    .from('job_photos')
    .insert({ business_id: businessId, job_id: id, url: publicUrl, type: data.type, caption: data.caption })
    .select()
    .single();
  if (error) throw error;
  return photo as JobPhoto;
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
  const businessId = await getBusinessId();
  const { data: customer } = await supabase
    .from('customers')
    .select('id, name')
    .eq('business_id', businessId)
    .eq('id', data.customer_id)
    .single();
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
