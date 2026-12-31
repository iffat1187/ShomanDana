import { AREAS, NEEDS, type Area, type Kind, type Need, type Period } from "./options";
import { DAY, dhakaDay, taka, toBangla } from "./format";

export const CAPACITY_FRESH_DAYS = 7;

export type ServiceFacts = {
  id: string;
  code: string;
  kind: Kind;
  title: string;
  summary: string;
  branchLabel: string;
  orgName: string;
  area: Area;
  minAge: number;
  maxAge: number;
  supports: Need[];
  missing: Need[];
  languages: string[];
  schedule: string;
  feeBdt: number | null;
  feePeriod: Period;
  capacity: "open" | "waitlist" | "closed" | "unknown";
  capacityAt: Date;
  published: boolean;
  identityState: "pending" | "verified" | "suspended";
  mandateState: "active" | "pending" | "suspended";
  mandateUntil: string;
  check: { status: "verified" | "pending" | "suspended"; scope: string; checkedAt: Date; validUntil: string } | null;
};

/** Null means the family skipped the question or is not sure. */
export type Criteria = {
  kind: Kind | null;
  age: number | null;
  area: Area | null;
  needs: Need[];
  budget: number | null;
  period: Period;
};

export type Group = "now" | "ask" | "blocked";
export type Assessment = { group: Group; fits: string[]; asks: string[]; blocks: string[]; budgetGap: number };

/** Current capacity. A claim older than seven days is no longer trusted. */
export function currentCapacity(s: ServiceFacts, now: Date): ServiceFacts["capacity"] {
  return now.getTime() - s.capacityAt.getTime() > CAPACITY_FRESH_DAYS * DAY ? "unknown" : s.capacity;
}

/** Why this service may not receive any request today, whoever asks. */
export function standingBlocks(s: ServiceFacts, now: Date): string[] {
  const today = dhakaDay(now);
  const blocks: string[] = [];
  if (!s.published) blocks.push("সেবাটি এখন প্রকাশিত নেই");
  if (s.identityState !== "verified") blocks.push("প্রতিষ্ঠানের পরিচয় যাচাই করা নেই");
  if (s.mandateState !== "active" || s.mandateUntil < today) blocks.push("শাখাটির তথ্য নেওয়ার অনুমোদন এখন চালু নেই");
  if (!s.check || s.check.status !== "verified") blocks.push("সেবাটির প্রমাণ যাচাই করা নেই");
  else if (s.check.validUntil < today) blocks.push("সেবাটির প্রমাণের মেয়াদ শেষ");
  return blocks;
}

/** Checked, authorized and with a recently confirmed free seat. */
export const openNow = (s: ServiceFacts, now: Date) => !standingBlocks(s, now).length && currentCapacity(s, now) === "open";

function capacityBlock(s: ServiceFacts, now: Date): string | null {
  switch (currentCapacity(s, now)) {
    case "open": return null;
    case "waitlist": return "এখন অপেক্ষমাণ তালিকা চলছে";
    case "closed": return "এখন আসন নেই";
    case "unknown": return `আসনের তথ্য ${toBangla(CAPACITY_FRESH_DAYS)} দিনের বেশি পুরোনো`;
  }
}

// Check the provider before the family supplies a child's details.
export function serviceAvailability(s: ServiceFacts, now: Date): Assessment {
  return assess(s, { kind: s.kind, age: s.minAge, area: s.area, needs: [], budget: null, period: s.feePeriod }, now);
}

export type Price = Pick<ServiceFacts, "feeBdt" | "feePeriod">;

export function budgetProblem(s: Price, budget: number | null, period: Period) {
  if (!s.feeBdt || budget === null) return null;
  if (s.feePeriod !== period) return { gap: 0, reason: "খরচের হিসাব আপনার বাজেটের সময়ের সঙ্গে মেলানো যাচ্ছে না" };
  const gap = s.feeBdt - budget;
  return gap > 0 ? { gap, reason: `বাজেটের চেয়ে ${taka(gap)} বেশি` } : null;
}

export function assess(s: ServiceFacts, c: Criteria, now: Date): Assessment {
  const fits: string[] = [];
  const asks: string[] = [];
  const blocks = standingBlocks(s, now);
  let budgetGap = 0;

  if (c.age === null) asks.push(`বয়স ${toBangla(s.minAge)} থেকে ${toBangla(s.maxAge)} বছর হতে হয়`);
  else if (c.age < s.minAge || c.age > s.maxAge) blocks.push(`বয়স ${toBangla(s.minAge)} থেকে ${toBangla(s.maxAge)} বছর হতে হবে`);
  else fits.push(`বয়স ${toBangla(s.minAge)}–${toBangla(s.maxAge)}-এর মধ্যে`);

  for (const need of c.needs) {
    if (s.supports.includes(need)) fits.push(`${NEEDS[need]} আছে`);
    else if (s.missing.includes(need)) blocks.push(`${NEEDS[need]} নেই`);
    else asks.push(`${NEEDS[need]} আছে কি না জানা নেই`);
  }

  if (s.feeBdt === null) asks.push("খরচ জানা নেই, এটি বিনা মূল্যে নাও হতে পারে");
  else if (s.feeBdt === 0) fits.push("বিনা মূল্যে");
  else if (c.budget !== null) {
    const problem = budgetProblem(s, c.budget, c.period);
    if (problem) {
      budgetGap = problem.gap;
      (budgetGap ? blocks : asks).push(problem.reason);
    } else fits.push("বাজেটের মধ্যে");
  }

  const capacity = capacityBlock(s, now);
  if (capacity) (currentCapacity(s, now) === "unknown" ? asks : blocks).push(capacity);

  if (c.area && c.area !== s.area) fits.push(`${AREAS[s.area]} এলাকায়`);
  return { group: blocks.length ? "blocked" : asks.length ? "ask" : "now", fits, asks, blocks, budgetGap };
}

/** The missing amount when the fee is the only thing in the way. Zero when anything else is unknown or closed. */
export function costGap(r: Assessment): number {
  return r.budgetGap > 0 && r.blocks.length === 1 && !r.asks.length ? r.budgetGap : 0;
}
export const costGapText = (gap: number, period: Period) => `${period === "month" ? "প্রতি মাসে" : "একবারে"} আরও ${taka(gap)} লাগবে`;

export type Match = { service: ServiceFacts; result: Assessment };

const ORDER: Record<Group, number> = { now: 0, ask: 1, blocked: 2 };

/**
 * Finds services of one kind. Essential needs are never dropped to produce a
 * result, and other areas are searched only when the family asks.
 */
export function findServices(
  all: ServiceFacts[], c: Criteria, now: Date, opts: { widen?: boolean; exclude?: string[] } = {},
): Match[] {
  return all
    .filter((s) => s.published && (!c.kind || s.kind === c.kind))
    .filter((s) => opts.widen || !c.area || s.area === c.area)
    .filter((s) => !opts.exclude?.includes(s.id))
    .filter((s) => c.age === null || (c.age >= s.minAge && c.age <= s.maxAge))
    .map((service) => ({ service, result: assess(service, c, now) }))
    .sort((a, b) =>
      ORDER[a.result.group] - ORDER[b.result.group] ||
      Number(a.service.area !== c.area) - Number(b.service.area !== c.area) ||
      feeOrder(a.service, c) - feeOrder(b.service, c) ||
      b.service.capacityAt.getTime() - a.service.capacityAt.getTime() ||
      a.service.code.localeCompare(b.service.code));
}

function feeOrder(s: ServiceFacts, c: Criteria): number {
  if (s.feeBdt === 0) return 0;
  if (s.feeBdt === null || s.feePeriod !== c.period) return Number.MAX_SAFE_INTEGER;
  return s.feeBdt;
}
