import { DAY, dhakaDay, toBangla } from "./format";
import { STUDENT_LEVELS, type StudentLevel } from "./options";

export const EXAM_AREAS = { savar: "সাভার", dhamrai: "ধামরাই", mirpur: "মিরপুর" } as const;

export const ENTRY_STATES = { draft: "খসড়া", submitted: "জমা দেওয়া", accepted: "গ্রহণ করা হয়েছে", returned: "ফেরত এসেছে" } as const;
export type EntryState = keyof typeof ENTRY_STATES;

export const FORMATS = { print: "সাধারণ ছাপা", large: "বড় অক্ষর", braille: "ব্রেইল", read_aloud: "পড়ে শোনানো" } as const;
export type QuestionFormat = keyof typeof FORMATS;

export const ADJUSTMENTS = {
  extra_time: { label: "অতিরিক্ত সময়", why: "২০২৫ সালের নীতিমালায় প্রতি ঘণ্টায় ১৫ মিনিট, কমপক্ষে ১০ মিনিট" },
  ground_floor: { label: "নিচতলার কক্ষ", why: "সিঁড়ি ছাড়া বসার ব্যবস্থা" },
  written_instructions: { label: "লিখিত নির্দেশনা", why: "মুখের কথার সঙ্গে লেখা নির্দেশ" },
  computer: { label: "কম্পিউটার বা যন্ত্র", why: "স্ক্রিন রিডার বা টাইপ করার যন্ত্র" },
  light: { label: "বাড়তি আলো", why: "কম দৃষ্টির জন্য" },
  rest: { label: "মাঝে বিরতি", why: "ওষুধ, খাবার বা বিশ্রামের জন্য" },
} as const;
export type Adjustment = keyof typeof ADJUSTMENTS;
export const DECISIONS = { asked: "উত্তর বাকি", approved: "অনুমোদিত", declined: "অনুমোদন হয়নি" } as const;
export type Decision = keyof typeof DECISIONS;

/** Only whether each paper is ready. The app never takes a picture or a number from a document. */
export const DOCUMENTS = {
  registration: { label: "নিবন্ধন কার্ড", fix: "স্কুলের অফিস থেকে নকল তুলুন" },
  photo: { label: "পাসপোর্ট মাপের ছবি", fix: "সাম্প্রতিক দুই কপি তুলে রাখুন" },
  disability: { label: "সুবর্ণ নাগরিক কার্ড বা চিকিৎসকের সনদ", fix: "উপজেলা সমাজসেবা অফিসে কথা বলুন। সনদ ছয় মাসের বেশি পুরোনো হলে নতুন নিন" },
  consent: { label: "অভিভাবকের স্বাক্ষর করা আবেদন", fix: "স্কুল থেকে ফরম নিয়ে অভিভাবকের স্বাক্ষর নিন" },
} as const;
export type DocumentKey = keyof typeof DOCUMENTS;

export const STEPS = {
  notice: { label: "বিজ্ঞপ্তি পড়া", owner: "আপনি" },
  documents: { label: "কাগজপত্র গোছানো", owner: "আপনি ও অভিভাবক" },
  support: { label: "দরকারি সুবিধা চাওয়া", owner: "আপনি" },
  fee: { label: "ফি দেওয়া", owner: "অভিভাবক" },
  submit: { label: "আবেদন জমা", owner: "আপনি" },
  card: { label: "প্রবেশপত্র মেলানো", owner: "আপনি" },
} as const;
export type Step = keyof typeof STEPS;

// ---- Eligibility ----

export type Criteria = { minAge: number | null; maxAge: number | null; level: StudentLevel | null; attendance: number | null };
export type Answers = { age: number; level: StudentLevel; attendance: number };
export type Finding = { label: string; state: "yes" | "no" | "unknown"; text: string };

/** One missing rule in the notice is enough to need the office. Silence is never a pass. */
export function reviewEligibility(c: Criteria, a: Answers): { result: "yes" | "no" | "review"; findings: Finding[] } {
  const rule = (label: string, known: boolean, ok: boolean, text: string): Finding =>
    known ? { label, state: ok ? "yes" : "no", text } : { label, state: "unknown", text: "বিজ্ঞপ্তিতে লেখা নেই" };
  const findings = [
    rule("বয়স", c.minAge !== null && c.maxAge !== null, a.age >= (c.minAge ?? 0) && a.age <= (c.maxAge ?? 0), `${toBangla(c.minAge ?? 0)} থেকে ${toBangla(c.maxAge ?? 0)} বছর`),
    rule("শ্রেণি", c.level !== null, a.level === c.level, c.level ? STUDENT_LEVELS[c.level] : ""),
    rule("উপস্থিতি", c.attendance !== null, a.attendance >= (c.attendance ?? 0), `কমপক্ষে ${toBangla(c.attendance ?? 0)}%`),
  ];
  const has = (s: Finding["state"]) => findings.some((f) => f.state === s);
  return { result: has("no") ? "no" : has("unknown") ? "review" : "yes", findings };
}

// ---- Timetable and travel ----

export type Slot = {
  key: string; title: string; centre: string; place: string; meeting: string;
  reportAt: Date; startAt: Date; endAt: Date; extra: number;
};
export type Leg = { fromKey: string; toKey: string; travel: number; delay: number; rest: number };

/** Extra time is added here and nowhere else, so it is counted once. */
export const finishOf = (s: Pick<Slot, "endAt" | "extra">) => new Date(s.endAt.getTime() + s.extra * 60_000);

/** Minutes left over between two papers. Negative means that many are missing. */
export function slack(finish: Date, nextReport: Date, leg: Pick<Leg, "travel" | "delay" | "rest">): number {
  return Math.floor((nextReport.getTime() - finish.getTime()) / 60_000) - leg.travel - leg.delay - leg.rest;
}

export type Gap = { from: Slot; to: Slot; state: "overlap" | "short" | "unknown" | "ok"; minutes: number };

/** Compares each paper with the one before it that finishes last. */
export function checkGaps(slots: Slot[], legs: Leg[]): Gap[] {
  const sorted = [...slots].sort((a, b) => a.reportAt.getTime() - b.reportAt.getTime());
  const gaps: Gap[] = [];
  let last: Slot | undefined;
  for (const to of sorted) {
    if (last) {
      const from = last, finish = finishOf(from);
      const between = Math.floor((to.reportAt.getTime() - finish.getTime()) / 60_000);
      const leg = legs.find((l) => l.fromKey === from.key && l.toKey === to.key);
      if (between < 0) gaps.push({ from, to, state: "overlap", minutes: between });
      else if (dhakaDay(finish) === dhakaDay(to.reportAt) || leg) {
        if (from.centre === to.centre && !leg) gaps.push({ from, to, state: "ok", minutes: between });
        else if (!leg) gaps.push({ from, to, state: "unknown", minutes: between });
        else { const left = slack(finish, to.reportAt, leg); gaps.push({ from, to, state: left < 0 ? "short" : "ok", minutes: left }); }
      }
      if (finishOf(to) <= finish) continue;
    }
    last = to;
  }
  return gaps;
}

export const COST_LINES = { fare: "নিজের যাওয়া-আসা", helper: "সঙ্গীর যাওয়া-আসা", food: "খাবার", stay: "থাকা" } as const;
export type CostKey = keyof typeof COST_LINES;
export type Costs = Partial<Record<CostKey, number | null>>;

export function budget(costs: Costs, funds: number | null): { total: number; unknown: string[]; short: number | null; left: number | null } {
  const keys = Object.keys(COST_LINES) as CostKey[];
  const total = keys.reduce((n, k) => n + (costs[k] ?? 0), 0);
  const unknown = keys.filter((k) => costs[k] === null || costs[k] === undefined).map((k) => COST_LINES[k]);
  return { total, unknown, short: funds === null ? null : Math.max(0, total - funds), left: funds === null || unknown.length ? null : Math.max(0, funds - total) };
}

// ---- Admit card and notices ----

export type Card = { centre: string; room: string; reportAt: Date };
const plain = (v: string) => toBangla(v).normalize("NFC").replace(/[\s,।.-]+/g, "").toLowerCase();

export function cardDifferences(official: Card, card: Card): ("centre" | "room" | "reportAt")[] {
  const out: ("centre" | "room" | "reportAt")[] = [];
  if (plain(official.centre) !== plain(card.centre)) out.push("centre");
  if (plain(official.room) !== plain(card.room)) out.push("room");
  if (official.reportAt.getTime() !== card.reportAt.getTime()) out.push("reportAt");
  return out;
}

export type PaperVersion = { revision: number; centre: string; room: string; meeting: string; reportAt: Date; startAt: Date; endAt: Date; source: string; publishedAt: Date };
export const PAPER_FIELDS = { centre: "কেন্দ্র", room: "কক্ষ", meeting: "দেখা করার জায়গা", reportAt: "পৌঁছানোর সময়", startAt: "শুরু", endAt: "শেষ" } as const;
export type PaperField = keyof typeof PAPER_FIELDS;

export function changedFields(before: PaperVersion, after: PaperVersion): PaperField[] {
  return (Object.keys(PAPER_FIELDS) as PaperField[]).filter((k) => String(before[k] instanceof Date ? +before[k] : before[k]) !== String(after[k] instanceof Date ? +after[k] : after[k]));
}

// ---- What to do next ----

export type Todo = { step: Step | "changed" | "decision"; title: string; owner: string; due: Date | string; href: string; help: string };

/** When each step is due, counted back from the last day to apply and the first paper. */
export function stepDue(step: Step, applyBy: string, firstReport: Date | null): string {
  const before = (n: number) => dhakaDay(new Date(new Date(`${applyBy}T00:00:00+06:00`).getTime() - n * DAY));
  if (step === "card") return firstReport ? dhakaDay(new Date(firstReport.getTime() - 3 * DAY)) : applyBy;
  return { notice: before(3), documents: before(2), support: before(2), fee: before(1), submit: applyBy }[step];
}
