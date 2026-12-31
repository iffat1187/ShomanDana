export const SMALL_GROUP = 5;

export type GapRow = { kind: string; area: string; cases: number; waiting: number };

/** Groups under five are hidden, so nobody can be picked out of a public number. */
export function hideSmall<T extends { cases: number }>(rows: T[]): { shown: T[]; hidden: number } {
  const shown = rows.filter((r) => r.cases >= SMALL_GROUP);
  return { shown, hidden: rows.length - shown.length };
}

/**
 * Groups that may be shown at all. The page also gives overall totals, so the
 * hidden groups together must be five or more too. Otherwise a subtraction
 * would give the small number away, and the smallest shown group is held back.
 */
export function publishable<T extends { cases: number }>(rows: T[]): T[] {
  const shown = [...hideSmall(rows).shown].sort((a, b) => b.cases - a.cases);
  const total = rows.reduce((n, r) => n + r.cases, 0);
  const rest = () => total - shown.reduce((n, r) => n + r.cases, 0);
  while (shown.length && rest() > 0 && rest() < SMALL_GROUP) shown.pop();
  return shown;
}

export type GapCell = { waiting: number; cases: number; percent: number; level: 0 | 1 | 2 | 3 };
export const LEVELS = ["কোনোটি বাকি নেই", "কম", "মাঝারি", "বেশি"] as const;

/** Null covers both "too few" and "none at all", so a reader cannot tell which. */
export function gapCell(shown: GapRow[], area: string, kind: string): GapCell | null {
  const g = shown.find((r) => r.area === area && r.kind === kind);
  if (!g) return null;
  const percent = Math.round((g.waiting / g.cases) * 100);
  return { waiting: g.waiting, cases: g.cases, percent, level: !g.waiting ? 0 : g.waiting * 3 <= g.cases ? 1 : g.waiting * 3 <= g.cases * 2 ? 2 : 3 };
}
