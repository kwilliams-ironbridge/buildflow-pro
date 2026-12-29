import type { Customer, LineItem } from './mockData';
import type { ProfileData } from './profileStorage';
import { formatDay } from './dates';

/**
 * What the customer actually receives. Pure functions, so the tests can read
 * every word of it without a phone.
 */
export interface SendableDocument {
  kind: 'Invoice' | 'Estimate';
  id: string;
  customer_id: string;
  created_at: string;
  total: number;
  line_items: LineItem[];
  title?: string;
  description?: string;
  notes?: string;
  due_date?: string;
  valid_until?: string;
  amount_paid?: number;
  balance_due?: number;
}

const money = (n: number) =>
  '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Same four characters the screen shows, so both sides quote one number. */
export const documentNumber = (doc: Pick<SendableDocument, 'id'>) => doc.id.slice(-4).toUpperCase();

/** Never "Set up your profile": that is a hint for the owner, not a letterhead. */
export function senderName(p: ProfileData): string {
  return p.businessName.trim() || p.fullName.trim();
}

const contactLines = (p: ProfileData) => [p.phone, p.email].map((s) => s.trim()).filter(Boolean);

export function documentSubject(doc: SendableDocument, profile: ProfileData): string {
  const from = senderName(profile);
  return `${doc.kind} #${documentNumber(doc)}${from ? ` from ${from}` : ''}`;
}

export const documentFileName = (doc: SendableDocument) => `${doc.kind}-${documentNumber(doc)}.pdf`;

function keyDates(doc: SendableDocument): [string, string][] {
  const rows: [string, string][] = [['Date', formatDay(doc.created_at)]];
  if (doc.kind === 'Invoice' && doc.due_date) rows.push(['Due', formatDay(doc.due_date)]);
  if (doc.kind === 'Estimate' && doc.valid_until) rows.push(['Valid until', formatDay(doc.valid_until)]);
  return rows;
}

function totals(doc: SendableDocument): [string, string][] {
  const rows: [string, string][] = [['Total', money(doc.total)]];
  if (doc.kind === 'Invoice') {
    if (doc.amount_paid) rows.push(['Paid', money(doc.amount_paid)]);
    rows.push(['Balance due', money(doc.balance_due ?? doc.total)]);
  }
  return rows;
}

export function documentText(doc: SendableDocument, customer: Customer | null, profile: ProfileData): string {
  const lines = [documentSubject(doc, profile)];
  if (customer?.name) lines.push(`For: ${customer.name}`);
  if (doc.title) lines.push(doc.title);
  for (const [k, v] of keyDates(doc)) lines.push(`${k}: ${v}`);
  lines.push('');
  for (const li of doc.line_items) lines.push(`${li.description} x${li.quantity}: ${money(li.total)}`);
  lines.push('');
  for (const [k, v] of totals(doc)) lines.push(`${k}: ${v}`);
  if (doc.notes) lines.push('', doc.notes);
  const contact = contactLines(profile).join(' / ');
  if (contact) lines.push('', `Questions? ${contact}`);
  return lines.join('\n');
}

const STYLE = `
@page { size: letter; margin: 0.7in; }
body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #1c1917; font-size: 12pt; margin: 0; }
.top { display: flex; justify-content: space-between; margin-bottom: 28px; }
h1 { font-size: 22pt; margin: 0 0 4px; }
h2 { font-size: 15pt; margin: 0 0 4px; }
.r { text-align: right; }
.m { color: #57534e; }
table { width: 100%; border-collapse: collapse; margin-top: 24px; }
thead { display: table-header-group; }
tr { page-break-inside: avoid; }
th { text-align: left; font-size: 10pt; color: #57534e; border-bottom: 2px solid #1c1917; padding: 6px 4px; }
td { border-bottom: 1px solid #d6d3d1; padding: 8px 4px; vertical-align: top; overflow-wrap: anywhere; }
th.n, td.n { text-align: right; white-space: nowrap; }
.sums { width: 50%; margin-left: 50%; margin-top: 12px; }
.sums td { border: 0; padding: 4px; }
.sums tr:last-child td { font-weight: 700; font-size: 15pt; border-top: 2px solid #1c1917; padding-top: 8px; }
.notes { margin-top: 28px; white-space: pre-wrap; }
`;

export function documentHtml(doc: SendableDocument, customer: Customer | null, profile: ProfileData): string {
  const items = doc.line_items
    .map(
      (li) =>
        `<tr><td>${esc(li.description)}</td><td class="n">${esc(li.quantity)}</td>` +
        `<td class="n">${money(li.unit_price)}</td><td class="n">${money(li.total)}</td></tr>`,
    )
    .join('');
  const name = senderName(profile);
  const from =
    (name ? `<h2>${esc(name)}</h2>` : '') +
    contactLines(profile).map((c) => `<div class="m">${esc(c)}</div>`).join('');
  const dates = keyDates(doc).map(([k, v]) => `<div class="m">${k}: ${esc(v)}</div>`).join('');
  const to = customer
    ? `<div class="m">For</div><strong>${esc(customer.name)}</strong>` +
      (customer.address ? `<div>${esc(customer.address)}</div>` : '')
    : '';
  const sums = totals(doc).map(([k, v]) => `<tr><td>${k}</td><td class="n">${v}</td></tr>`).join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${STYLE}</style></head><body>
<div class="top"><div>${from}</div><div class="r"><h1>${doc.kind}</h1><div>#${esc(documentNumber(doc))}</div>${dates}</div></div>
<div>${to}</div>
${doc.title ? `<p><strong>${esc(doc.title)}</strong></p>` : ''}
${doc.description ? `<p>${esc(doc.description)}</p>` : ''}
<table><thead><tr><th>Description</th><th class="n">Qty</th><th class="n">Price</th><th class="n">Amount</th></tr></thead><tbody>${items}</tbody></table>
<table class="sums"><tbody>${sums}</tbody></table>
${doc.notes ? `<div class="notes">${esc(doc.notes)}</div>` : ''}
</body></html>`;
}
