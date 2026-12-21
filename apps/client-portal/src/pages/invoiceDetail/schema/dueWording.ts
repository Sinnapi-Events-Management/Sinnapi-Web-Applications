import { formatDocumentDate } from '@sinnapi/ui/documents';

export type DueTone = 'overdue' | 'soon' | 'later';

const DAY_MS = 86_400_000;

/** Whole days from `today` to `due`, both `YYYY-MM-DD` (Kampala dates). */
export function daysUntil(due: string, today: string): number {
  const at = (d: string) => {
    const [y, m, day] = d.slice(0, 10).split('-').map(Number);
    return Date.UTC(y, m - 1, day);
  };
  return Math.round((at(due) - at(today)) / DAY_MS);
}

/**
 * "Overdue by 3 days", "Due today", "Due in 5 days" — the due date as a
 * reader thinks of it, with the date itself after. Only for an invoice that
 * still has money owing; a paid or cancelled one has no due date to speak of.
 */
export function dueWording(due: string, today: string): { text: string; tone: DueTone } {
  const days = daysUntil(due, today);
  const date = formatDocumentDate(due);
  const plural = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
  if (days < 0) return { text: `Overdue by ${plural(-days)} · was due ${date}`, tone: 'overdue' };
  if (days === 0) return { text: `Due today · ${date}`, tone: 'soon' };
  if (days <= 3) return { text: `Due in ${plural(days)} · ${date}`, tone: 'soon' };
  return { text: `Due ${date} · in ${plural(days)}`, tone: 'later' };
}
