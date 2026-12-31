import { LANGUAGES, SCRIBE_LEVELS, STUDENT_LEVELS, keysOf, type Language, type ScribeLevel, type StudentLevel } from "./options";

/**
 * The highest class a scribe may be in, from Schedule 1 of Bangladesh's 2025
 * scribe policy. Class 6 to 9 students need someone at least one class below.
 */
const LIMIT: Record<StudentLevel, ScribeLevel> = { "6": "5", "7": "6", "8": "7", "9": "8", ssc: "8", hsc: "10" };
const RANK = Object.fromEntries(keysOf(SCRIBE_LEVELS).map((l) => [l, l === "hsc" ? 12 : Number(l)])) as Record<ScribeLevel, number>;

export const rankOf = (l: ScribeLevel) => RANK[l];

export function highestScribeLevel(student: StudentLevel): ScribeLevel {
  return LIMIT[student];
}

export const levelAllowed = (scribe: ScribeLevel, student: StudentLevel) => RANK[scribe] <= RANK[LIMIT[student]];

export type ScribeFacts = {
  id: string;
  code: string;
  level: ScribeLevel;
  languages: Language[];
  subjects: string;
  /** Days this scribe is away or already promised to another student. */
  takenOn: string[];
  active: boolean;
};

export type ExamNeed = { examOn: string; language: Language; level: StudentLevel };
export type ScribeMatch = { scribe: ScribeFacts; reasons: string[] };

/** An empty list of reasons means this scribe can be asked. */
export function scribeBlocks(s: ScribeFacts, need: ExamNeed): string[] {
  const reasons: string[] = [];
  if (!s.active) reasons.push("এখন সহায়তা দিচ্ছেন না");
  if (!levelAllowed(s.level, need.level)) {
    reasons.push(`${STUDENT_LEVELS[need.level]}র পরীক্ষায় শ্রুতিলেখক সর্বোচ্চ ${SCRIBE_LEVELS[LIMIT[need.level]]}র হতে পারেন`);
  }
  if (!s.languages.includes(need.language)) reasons.push(`${LANGUAGES[need.language]} লেখেন না`);
  if (s.takenOn.includes(need.examOn)) reasons.push("সেদিন ব্যস্ত");
  return reasons;
}

/** Suitable scribes first, closest to the student's own class at the top. */
export function findScribes(all: ScribeFacts[], need: ExamNeed, exclude: string[] = []): ScribeMatch[] {
  return all
    .filter((s) => !exclude.includes(s.id))
    .map((scribe) => ({ scribe, reasons: scribeBlocks(scribe, need) }))
    .sort((a, b) =>
      Number(a.reasons.length > 0) - Number(b.reasons.length > 0) ||
      RANK[b.scribe.level] - RANK[a.scribe.level] ||
      a.scribe.code.localeCompare(b.scribe.code));
}
