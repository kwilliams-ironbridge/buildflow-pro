/**
 * Day-only dates ("2026-12-29") and what they mean.
 *
 * `new Date("2026-12-29")` is midnight in Greenwich, which is still the 28th
 * anywhere in the United States. Every due date on screen read one day early,
 * and `toISOString()` pushed a date picked in the evening to the next day.
 * Harmless on a private screen, not on a bill a customer receives.
 */
export function parseDay(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return new Date(value);
}

/** The calendar day the user actually picked, wherever they are. */
export function toDayString(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatDay(value?: string): string {
  if (!value) return '\u2014';
  return parseDay(value).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}
