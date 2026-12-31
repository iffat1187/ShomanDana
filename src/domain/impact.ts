import { DAY } from "./format";

export type Outcome = { openedAt: Date; startedAt: Date | null };

/**
 * Share of cases that started within 30 days, counting only cases that have
 * been open for the full 30 days. Null means there is not enough data yet.
 */
export function startRate(cases: Outcome[], now: Date): { mature: number; started: number; percent: number | null } {
  const mature = cases.filter((c) => now.getTime() - c.openedAt.getTime() >= 30 * DAY);
  const started = mature.filter((c) => c.startedAt && c.startedAt.getTime() - c.openedAt.getTime() <= 30 * DAY).length;
  return { mature: mature.length, started, percent: mature.length ? Math.round((started / mature.length) * 100) : null };
}
