import { findServices, type Match, type ServiceFacts } from "./match";
import { AGE_BANDS, type AgeBand, type Area, type Kind, type Need, type Period } from "./options";

export type Prefs = { band: AgeBand; area: Area; needs: Need[]; goal: Kind; budget: number | null; period: Period };

/**
 * Up to three services in the usual order. The kept age range is broad, so each
 * one still asks for the exact age, and nothing blocked is suggested.
 */
export function suggest(all: ServiceFacts[], p: Prefs, now: Date, exclude: string[] = []): Match[] {
  const { min, max } = AGE_BANDS[p.band];
  return findServices(all, { kind: p.goal, age: null, area: p.area, needs: p.needs, budget: p.budget, period: p.period }, now, { exclude })
    .filter(({ service, result }) => result.group !== "blocked" && service.minAge <= max && service.maxAge >= min).slice(0, 3);
}
