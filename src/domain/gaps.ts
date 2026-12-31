export const SMALL_GROUP = 5;

export type GapRow = { kind: string; area: string; cases: number; waiting: number };

/** Groups under five are hidden, so nobody can be picked out of a public number. */
export function hideSmall<T extends { cases: number }>(rows: T[]): { shown: T[]; hidden: number } {
  const shown = rows.filter((r) => r.cases >= SMALL_GROUP);
  return { shown, hidden: rows.length - shown.length };
}
