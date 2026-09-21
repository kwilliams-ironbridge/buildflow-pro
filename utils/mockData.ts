// Mock data for BuildFlow MVP
// Structured to be easily swappable with real API calls

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes?: string;
  created_at: string;
}

export interface CustomerDetail extends Customer {
  estimates: Estimate[];
  jobs: Job[];
  invoices: Invoice[];
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
  type: 'labor' | 'material' | 'other';
}

export interface Estimate {
  id: string;
  customer_id: string;
  title: string;
  description?: string;
  status: 'draft' | 'sent' | 'approved' | 'declined';
  total: number;
  valid_until?: string;
  created_at: string;
  /** Stamped when the estimate is marked sent. */
  sent_at?: string;
  /** Stamped when the customer approves it. */
  approved_at?: string;
  customer?: { id: string; name: string };
}

export interface EstimateDetail extends Estimate {
  line_items: LineItem[];
}

export interface Job {
  id: string;
  customer_id: string;
  title: string;
  description?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  scheduled_date: string;
  scheduled_time?: string;
  crew_notes?: string;
  created_at: string;
  /** Stamped when the crew actually starts, which is rarely the scheduled day. */
  started_at?: string;
  /** Stamped when the job is marked complete. */
  completed_at?: string;
  customer?: { id: string; name: string; address: string };
  estimate_id?: string;
}

export interface JobNote {
  id: string;
  job_id: string;
  content: string;
  created_at: string;
}

export interface TimeEntry {
  id: string;
  job_id: string;
  worker_name: string;
  hours: number;
  date: string;
  notes?: string;
  created_at: string;
}

export interface JobPhoto {
  id: string;
  job_id: string;
  url: string;
  type: 'before' | 'after' | 'progress';
  caption?: string;
  created_at: string;
}

export interface JobDetail extends Job {
  notes: JobNote[];
  time_entries: TimeEntry[];
  photos: JobPhoto[];
}

export interface Invoice {
  id: string;
  customer_id: string;
  job_id?: string;
  estimate_id?: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  total: number;
  amount_paid: number;
  balance_due: number;
  due_date?: string;
  notes?: string;
  created_at: string;
  /** Stamped the moment the invoice is marked sent. */
  sent_at?: string;
  /** Stamped the moment the balance reaches zero. The date it got paid. */
  paid_at?: string;
  customer?: { id: string; name: string };
}

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  payment_method: 'cash' | 'check' | 'card' | 'bank_transfer' | 'other';
  payment_date: string;
  notes?: string;
  created_at: string;
}

export interface InvoiceDetail extends Invoice {
  line_items: LineItem[];
  payments: Payment[];
}

export interface DashboardData {
  todays_jobs: Job[];
  open_estimates: Estimate[];
  outstanding_invoices: Invoice[];
  revenue_this_month: number;
  total_outstanding: number;
  jobs_this_week: number;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const today = new Date().toISOString().split('T')[0];
const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
const lastMonth = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'c1',
    name: 'Marcus & Linda Thornton',
    phone: '(512) 555-0142',
    email: 'mthornton@email.com',
    address: '4821 Ridgewood Dr, Austin, TX 78731',
    notes: 'Prefers morning appointments. Has a dog — call before arriving.',
    created_at: '2024-11-15T10:00:00Z',
  },
  {
    id: 'c2',
    name: 'Riverside Properties LLC',
    phone: '(512) 555-0287',
    email: 'ops@riversideprops.com',
    address: '1200 Congress Ave, Suite 400, Austin, TX 78701',
    notes: 'Commercial client. Invoice net-30. Contact: Sarah Okafor.',
    created_at: '2024-10-03T09:00:00Z',
  },
  {
    id: 'c3',
    name: 'Derek & Priya Nair',
    phone: '(512) 555-0391',
    email: 'dnair@gmail.com',
    address: '7703 Shoal Creek Blvd, Austin, TX 78757',
    notes: 'Kitchen remodel project. Very detail-oriented.',
    created_at: '2025-01-08T14:00:00Z',
  },
  {
    id: 'c4',
    name: 'Westlake Community Church',
    phone: '(512) 555-0456',
    email: 'facilities@westlakechurch.org',
    address: '3300 Bee Cave Rd, Austin, TX 78746',
    notes: 'Non-profit. Requires 3 bids. Contact: Pastor Jim Reeves.',
    created_at: '2025-02-20T11:00:00Z',
  },
];

export const MOCK_LINE_ITEMS: Record<string, LineItem[]> = {
  e1: [
    { id: 'li1', description: 'Demo existing kitchen cabinets & countertops', quantity: 1, unit_price: 1200, total: 1200, type: 'labor' },
    { id: 'li2', description: 'Custom shaker cabinets (12 uppers, 8 lowers)', quantity: 20, unit_price: 285, total: 5700, type: 'material' },
    { id: 'li3', description: 'Quartz countertop installation', quantity: 42, unit_price: 95, total: 3990, type: 'labor' },
    { id: 'li4', description: 'Quartz slab material (Calacatta White)', quantity: 42, unit_price: 68, total: 2856, type: 'material' },
    { id: 'li5', description: 'Plumbing rough-in & fixture install', quantity: 1, unit_price: 850, total: 850, type: 'labor' },
    { id: 'li6', description: 'Electrical (under-cabinet lighting, outlets)', quantity: 1, unit_price: 620, total: 620, type: 'labor' },
  ],
  e2: [
    { id: 'li7', description: 'Bathroom tile removal & subfloor prep', quantity: 1, unit_price: 800, total: 800, type: 'labor' },
    { id: 'li8', description: 'Porcelain floor tile (12x24)', quantity: 85, unit_price: 12, total: 1020, type: 'material' },
    { id: 'li9', description: 'Tile installation labor', quantity: 85, unit_price: 18, total: 1530, type: 'labor' },
    { id: 'li10', description: 'Vanity & mirror installation', quantity: 1, unit_price: 450, total: 450, type: 'labor' },
    { id: 'li11', description: 'Vanity unit (36" double sink)', quantity: 1, unit_price: 1200, total: 1200, type: 'material' },
  ],
  e3: [
    { id: 'li12', description: 'Roof inspection & assessment', quantity: 1, unit_price: 250, total: 250, type: 'labor' },
    { id: 'li13', description: 'Architectural shingles (30-year)', quantity: 28, unit_price: 145, total: 4060, type: 'material' },
    { id: 'li14', description: 'Tear-off & disposal', quantity: 1, unit_price: 1800, total: 1800, type: 'labor' },
    { id: 'li15', description: 'Underlayment & ice shield', quantity: 1, unit_price: 680, total: 680, type: 'material' },
    { id: 'li16', description: 'Installation labor', quantity: 1, unit_price: 2400, total: 2400, type: 'labor' },
  ],
  e4: [
    { id: 'li17', description: 'Deck framing & ledger board', quantity: 1, unit_price: 2200, total: 2200, type: 'labor' },
    { id: 'li18', description: 'Composite decking boards (Trex Transcend)', quantity: 320, unit_price: 14, total: 4480, type: 'material' },
    { id: 'li19', description: 'Railing system (aluminum)', quantity: 48, unit_price: 65, total: 3120, type: 'material' },
    { id: 'li20', description: 'Railing installation', quantity: 1, unit_price: 1100, total: 1100, type: 'labor' },
    { id: 'li21', description: 'Permit & inspection fees', quantity: 1, unit_price: 350, total: 350, type: 'other' },
  ],
  inv1: [
    { id: 'li22', description: 'Bathroom tile removal & subfloor prep', quantity: 1, unit_price: 800, total: 800, type: 'labor' },
    { id: 'li23', description: 'Porcelain floor tile (12x24)', quantity: 85, unit_price: 12, total: 1020, type: 'material' },
    { id: 'li24', description: 'Tile installation labor', quantity: 85, unit_price: 18, total: 1530, type: 'labor' },
    { id: 'li25', description: 'Vanity & mirror installation', quantity: 1, unit_price: 450, total: 450, type: 'labor' },
    { id: 'li26', description: 'Vanity unit (36" double sink)', quantity: 1, unit_price: 1200, total: 1200, type: 'material' },
  ],
  inv2: [
    { id: 'li27', description: 'Roof inspection & assessment', quantity: 1, unit_price: 250, total: 250, type: 'labor' },
    { id: 'li28', description: 'Architectural shingles (30-year)', quantity: 28, unit_price: 145, total: 4060, type: 'material' },
    { id: 'li29', description: 'Tear-off & disposal', quantity: 1, unit_price: 1800, total: 1800, type: 'labor' },
    { id: 'li30', description: 'Underlayment & ice shield', quantity: 1, unit_price: 680, total: 680, type: 'material' },
    { id: 'li31', description: 'Installation labor', quantity: 1, unit_price: 2400, total: 2400, type: 'labor' },
  ],
  inv3: [
    { id: 'li32', description: 'Deck framing & ledger board', quantity: 1, unit_price: 2200, total: 2200, type: 'labor' },
    { id: 'li33', description: 'Composite decking boards (Trex Transcend)', quantity: 320, unit_price: 14, total: 4480, type: 'material' },
    { id: 'li34', description: 'Railing system (aluminum)', quantity: 48, unit_price: 65, total: 3120, type: 'material' },
    { id: 'li35', description: 'Railing installation', quantity: 1, unit_price: 1100, total: 1100, type: 'labor' },
    { id: 'li36', description: 'Permit & inspection fees', quantity: 1, unit_price: 350, total: 350, type: 'other' },
  ],
};

export const MOCK_ESTIMATES: Estimate[] = [
  {
    id: 'e1',
    customer_id: 'c3',
    title: 'Full Kitchen Remodel',
    description: 'Complete kitchen renovation including cabinets, countertops, plumbing, and electrical.',
    status: 'approved',
    total: 15216,
    valid_until: '2026-08-30',
    created_at: '2026-07-01T09:00:00Z',
    customer: { id: 'c3', name: 'Derek & Priya Nair' },
  },
  {
    id: 'e2',
    customer_id: 'c1',
    title: 'Master Bath Renovation',
    description: 'Full bathroom tile replacement, new vanity, and fixture upgrades.',
    status: 'sent',
    total: 5000,
    valid_until: nextWeek,
    created_at: '2025-02-01T10:00:00Z',
    customer: { id: 'c1', name: 'Marcus & Linda Thornton' },
  },
  {
    id: 'e3',
    customer_id: 'c2',
    title: 'Commercial Roof Replacement',
    description: '28 square roof replacement with architectural shingles.',
    status: 'sent',
    total: 9190,
    valid_until: tomorrow,
    created_at: '2025-02-15T11:00:00Z',
    customer: { id: 'c2', name: 'Riverside Properties LLC' },
  },
  {
    id: 'e4',
    customer_id: 'c1',
    title: 'Backyard Deck Addition',
    description: '400 sq ft composite deck with aluminum railing system.',
    status: 'draft',
    total: 11250,
    valid_until: nextWeek,
    created_at: '2025-03-01T14:00:00Z',
    customer: { id: 'c1', name: 'Marcus & Linda Thornton' },
  },
];

export const MOCK_JOBS: Job[] = [
  {
    id: 'j1',
    customer_id: 'c3',
    title: 'Kitchen Remodel — Phase 1',
    description: 'Demo and cabinet installation phase.',
    status: 'in_progress',
    scheduled_date: today,
    scheduled_time: '08:00',
    crew_notes: 'Bring extra cabinet hardware. Park in driveway.',
    created_at: '2025-01-20T09:00:00Z',
    customer: { id: 'c3', name: 'Derek & Priya Nair', address: '7703 Shoal Creek Blvd, Austin, TX 78757' },
    estimate_id: 'e1',
  },
  {
    id: 'j2',
    customer_id: 'c1',
    title: 'Master Bath Tile Work',
    description: 'Tile removal, subfloor prep, and new tile installation.',
    status: 'scheduled',
    scheduled_date: today,
    scheduled_time: '13:00',
    crew_notes: 'Customer will be home. Use drop cloths throughout.',
    created_at: '2025-02-10T10:00:00Z',
    customer: { id: 'c1', name: 'Marcus & Linda Thornton', address: '4821 Ridgewood Dr, Austin, TX 78731' },
    estimate_id: 'e2',
  },
  {
    id: 'j3',
    customer_id: 'c2',
    title: 'Roof Replacement — Building A',
    description: 'Full tear-off and replacement of commercial roof.',
    status: 'scheduled',
    scheduled_date: tomorrow,
    scheduled_time: '07:00',
    crew_notes: 'Early start. Coordinate with property manager Sarah.',
    created_at: '2025-02-20T11:00:00Z',
    customer: { id: 'c2', name: 'Riverside Properties LLC', address: '1200 Congress Ave, Austin, TX 78701' },
    estimate_id: 'e3',
  },
  {
    id: 'j4',
    customer_id: 'c4',
    title: 'Fellowship Hall Flooring',
    description: 'LVP flooring installation in main fellowship hall.',
    status: 'completed',
    scheduled_date: yesterday,
    scheduled_time: '08:00',
    crew_notes: 'Job completed ahead of schedule.',
    created_at: '2025-01-05T09:00:00Z',
    customer: { id: 'c4', name: 'Westlake Community Church', address: '3300 Bee Cave Rd, Austin, TX 78746' },
  },
];

export const MOCK_JOB_DETAILS: Record<string, JobDetail> = {
  j1: {
    ...MOCK_JOBS[0],
    notes: [
      { id: 'n1', job_id: 'j1', content: 'Demo complete. Found water damage behind lower cabinets — need to address before install.', created_at: `${today}T09:45:00Z` },
      { id: 'n2', job_id: 'j1', content: 'Upper cabinets installed. Lower cabinets 50% done. On track for tomorrow.', created_at: `${today}T14:30:00Z` },
    ],
    time_entries: [
      { id: 't1', job_id: 'j1', worker_name: 'Alex Johnson', hours: 4, date: today, notes: 'Demo and prep', created_at: `${today}T12:00:00Z` },
      { id: 't2', job_id: 'j1', worker_name: 'Carlos Mendez', hours: 4, date: today, notes: 'Cabinet install', created_at: `${today}T12:00:00Z` },
    ],
    photos: [],
  },
  j2: {
    ...MOCK_JOBS[1],
    notes: [],
    time_entries: [],
    photos: [],
  },
  j3: {
    ...MOCK_JOBS[2],
    notes: [],
    time_entries: [],
    photos: [],
  },
  j4: {
    ...MOCK_JOBS[3],
    notes: [
      { id: 'n3', job_id: 'j4', content: 'All flooring installed. Looks great. Customer very happy.', created_at: `${yesterday}T16:00:00Z` },
    ],
    time_entries: [
      { id: 't3', job_id: 'j4', worker_name: 'Alex Johnson', hours: 8, date: yesterday, notes: 'Full day install', created_at: `${yesterday}T17:00:00Z` },
      { id: 't4', job_id: 'j4', worker_name: 'Marcus Webb', hours: 8, date: yesterday, notes: 'Full day install', created_at: `${yesterday}T17:00:00Z` },
    ],
    photos: [],
  },
};

export const MOCK_INVOICES: Invoice[] = [
  {
    id: 'inv1',
    customer_id: 'c1',
    job_id: 'j2',
    estimate_id: 'e2',
    status: 'sent',
    total: 5000,
    amount_paid: 0,
    balance_due: 5000,
    due_date: nextWeek,
    created_at: '2025-02-05T10:00:00Z',
    customer: { id: 'c1', name: 'Marcus & Linda Thornton' },
  },
  {
    id: 'inv2',
    customer_id: 'c2',
    estimate_id: 'e3',
    status: 'overdue',
    total: 9190,
    amount_paid: 4595,
    balance_due: 4595,
    due_date: lastMonth,
    created_at: '2024-12-15T11:00:00Z',
    customer: { id: 'c2', name: 'Riverside Properties LLC' },
  },
  {
    id: 'inv3',
    customer_id: 'c4',
    job_id: 'j4',
    status: 'paid',
    total: 11250,
    amount_paid: 11250,
    balance_due: 0,
    due_date: yesterday,
    created_at: '2025-01-10T09:00:00Z',
    customer: { id: 'c4', name: 'Westlake Community Church' },
  },
  {
    id: 'inv4',
    customer_id: 'c3',
    estimate_id: 'e1',
    status: 'draft',
    total: 15216,
    amount_paid: 0,
    balance_due: 15216,
    due_date: nextWeek,
    created_at: '2025-03-01T09:00:00Z',
    customer: { id: 'c3', name: 'Derek & Priya Nair' },
  },
];

export const MOCK_INVOICE_DETAILS: Record<string, InvoiceDetail> = {
  inv1: {
    ...MOCK_INVOICES[0],
    line_items: MOCK_LINE_ITEMS['inv1'],
    payments: [],
  },
  inv2: {
    ...MOCK_INVOICES[1],
    line_items: MOCK_LINE_ITEMS['inv2'],
    payments: [
      { id: 'p1', invoice_id: 'inv2', amount: 4595, payment_method: 'check', payment_date: '2024-12-20', notes: 'Check #4421 — 50% deposit', created_at: '2024-12-20T10:00:00Z' },
    ],
  },
  inv3: {
    ...MOCK_INVOICES[2],
    line_items: MOCK_LINE_ITEMS['inv3'],
    payments: [
      { id: 'p2', invoice_id: 'inv3', amount: 5625, payment_method: 'check', payment_date: '2025-01-12', notes: 'Check #1102 — 50% deposit', created_at: '2025-01-12T10:00:00Z' },
      { id: 'p3', invoice_id: 'inv3', amount: 5625, payment_method: 'bank_transfer', payment_date: '2025-01-28', notes: 'Final payment — ACH transfer', created_at: '2025-01-28T10:00:00Z' },
    ],
  },
  inv4: {
    ...MOCK_INVOICES[3],
    line_items: MOCK_LINE_ITEMS['e1'],
    payments: [],
  },
};
