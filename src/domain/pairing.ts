import { finishOf, type QuestionFormat, type Adjustment, type Slot } from "./exam";
import { toBangla } from "./format";
import { LANGUAGES, SCRIBE_LEVELS, type Language, type ScribeLevel, type StudentLevel } from "./options";
import { levelAllowed } from "./scribe";

export const SKILLS = { dictation: "শুনে দ্রুত লেখা", read_aloud: "প্রশ্ন পড়ে শোনানো", tables: "ছক ও চিত্র আঁকা", typing: "কম্পিউটারে লেখা" } as const;
export type Skill = keyof typeof SKILLS;

export const PAIR_ROLES = { primary: "প্রধান", standby: "বিকল্প" } as const;
export type PairRole = keyof typeof PAIR_ROLES;

export const BOOKING_STATES = {
  invited: "উত্তরের অপেক্ষা", accepted: "রাজি, অফিসের সিদ্ধান্ত বাকি", approved: "অনুমোদিত", declined: "পারবেন না বলেছেন",
  refused: "অফিস অনুমোদন দেয়নি", withdrawn: "সরে গেছেন", ended: "অফিস শেষ করেছে",
} as const;
export type BookingState = keyof typeof BOOKING_STATES;

export const EVIDENCE = { missing: "প্রমাণ দেওয়া হয়নি", waiting: "যাচাই বাকি", verified: "যাচাই হয়েছে", refused: "প্রমাণ মেলেনি" } as const;
export type EvidenceState = keyof typeof EVIDENCE;

export const EXERCISES = {
  paragraph: "একটি অনুচ্ছেদ বলে লেখানো, বানান ও দাঁড়িসহ",
  table: "একটি ছোট ছক পূরণ, ঘর ধরে ধরে",
  correction: "একটি ভুল উত্তর কেটে ঠিক করা",
} as const;
export type Exercise = keyof typeof EXERCISES;

/** Time a scribe has already given. A centre means the next duty elsewhere needs travel time. */
export type Busy = { from: Date; to: Date; centre?: string };
export const dutyTime = (p: Pick<Slot, "reportAt" | "endAt" | "extra" | "centre">): Busy => ({ from: p.reportAt, to: finishOf(p), centre: p.centre });

/** Half-open: a duty that ends at 11:30 does not overlap one that begins at 11:30. */
export function clash(a: Busy, b: Busy, travelMinutes: number): "overlap" | "travel" | null {
  if (a.from < b.to && b.from < a.to) return "overlap";
  if (!a.centre || !b.centre || a.centre === b.centre) return null;
  const between = a.from >= b.to ? a.from.getTime() - b.to.getTime() : b.from.getTime() - a.to.getTime();
  return between < travelMinutes * 60_000 ? "travel" : null;
}

export type ScribeCard = {
  id: string; code: string; level: ScribeLevel; languages: Language[]; subjects: string; skills: Skill[]; travel: number; evidence: EvidenceState; area: string; active: boolean;
};
export type PairNeed = Pick<Slot, "reportAt" | "endAt" | "extra" | "centre"> & {
  subject: string; centreArea: string; language: Language; format: QuestionFormat; supports: Adjustment[]; level: StudentLevel | null; rule: string | null;
};
export type Match = { blocks: string[]; review: string[]; reasons: string[] };

/** Blocks stop an invitation. Review points need a person. Nothing unknown counts as a pass. */
export function matchScribe(s: ScribeCard, need: PairNeed, busy: Busy[]): Match {
  const blocks: string[] = [], review: string[] = [], reasons: string[] = [];
  if (!s.active) blocks.push("এখন দায়িত্ব নিচ্ছেন না");
  if (s.languages.includes(need.language)) reasons.push(`${LANGUAGES[need.language]} লেখেন`);
  else blocks.push(`${LANGUAGES[need.language]} লেখেন না`);

  if (!need.rule || !need.level) review.push("এই কর্তৃপক্ষের শ্রুতিলেখকের নিয়ম প্রকাশ হয়নি");
  else if (levelAllowed(s.level, need.level)) reasons.push(`${SCRIBE_LEVELS[s.level]}, নিয়মের সীমার মধ্যে`);
  else blocks.push(`${SCRIBE_LEVELS[s.level]}, নিয়মের সীমার বাইরে`);

  if (s.evidence === "verified") reasons.push("শ্রেণির প্রমাণ যাচাই হয়েছে");
  else if (s.evidence === "refused") blocks.push("শ্রেণির প্রমাণ মেলেনি");
  else review.push("শ্রেণির প্রমাণ যাচাই হয়নি");

  // Which duty clashes, and why the person is busy, stay with the scribe.
  const found = busy.map((b) => clash(dutyTime(need), b, s.travel));
  if (found.includes("overlap")) blocks.push("এই সময়ে ব্যস্ত");
  else if (found.includes("travel")) blocks.push("অন্য কেন্দ্র থেকে আসার সময় নেই");
  else reasons.push("পুরো সময় ফাঁকা, বাড়তি সময়সহ");
  reasons.push(s.area === need.centreArea ? "কেন্দ্রের এলাকাতেই থাকেন" : `অন্য এলাকা থেকে আসেন, যাতায়াতে ${toBangla(s.travel)} মিনিট ধরেন`);

  if (s.subjects.includes(need.subject) || s.subjects === "সব বিষয়") reasons.push(`${need.subject} লেখার অভ্যাস আছে`);
  if (need.format === "read_aloud" && s.skills.includes("read_aloud")) reasons.push(SKILLS.read_aloud);
  if (need.supports.includes("computer") && s.skills.includes("typing")) reasons.push(SKILLS.typing);
  if (s.skills.includes("dictation")) reasons.push(SKILLS.dictation);
  return { blocks, review, reasons };
}

export type Wish = { id: string; options: string[] };

/**
 * One shift, several candidates. As many as possible get a primary scribe first,
 * even if a flexible scribe has to move. Only people left over become standbys.
 */
export function allocate(wishes: Wish[]): Map<string, { primary?: string; standby?: string }> {
  const taken = new Map<string, string>();
  const place = (w: Wish, seen: Set<string>): boolean => {
    for (const s of w.options) {
      if (seen.has(s)) continue;
      seen.add(s);
      const holder = wishes.find((x) => x.id === taken.get(s));
      if (!holder || place(holder, seen)) { taken.set(s, w.id); return true; }
    }
    return false;
  };
  for (const w of wishes) place(w, new Set());
  const out = new Map(wishes.map((w) => [w.id, {} as { primary?: string; standby?: string }]));
  for (const [s, id] of taken) out.get(id)!.primary = s;
  for (const w of wishes) {
    const free = out.get(w.id)!.primary && w.options.find((s) => !taken.has(s));
    if (free) { taken.set(free, w.id); out.get(w.id)!.standby = free; }
  }
  return out;
}
