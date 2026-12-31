import { dhakaDay, isDay, showDay, showTime, toBangla, toDhakaInput } from "./format";

export const FIELDS = {
  date: { label: "তারিখ", ask: "পরীক্ষা কোন দিন?" },
  start: { label: "শুরুর সময়", ask: "লেখা শুরু হবে কখন?" },
  centre: { label: "কেন্দ্র", ask: "কোন কেন্দ্রে?" },
  room: { label: "কক্ষ", ask: "কোন কক্ষে?" },
  meeting: { label: "দেখা করার জায়গা", ask: "দুজনের দেখা হবে কোথায়?" },
} as const;
export type Field = keyof typeof FIELDS;
export const FIELD_KEYS = Object.keys(FIELDS) as Field[];
export type Values = Record<Field, string>;

export const AGREEMENT_STATES = { answering: "উত্তর চলছে", confirming: "নিশ্চিত করা বাকি", review: "অফিসের পর্যালোচনা দরকার", done: "দুজনেই নিশ্চিত", ended: "আর চলে না" } as const;
export type AgreementState = keyof typeof AGREEMENT_STATES;
export const END_REASONS = { changed: "পরীক্ষার সময় বা জায়গা বদলেছে", person: "জুটি বদলেছে", left: "একজন যাচাই থেকে বেরিয়ে গেছেন", expired: "সময়সীমা শেষ" } as const;
export type EndReason = keyof typeof END_REASONS;

/** Places people may meet. Shown with an icon and always with its name. */
export const MEETING_POINTS = ["অভ্যর্থনা ডেস্ক", "মূল গেট", "পাশের গেট", "তথ্যকেন্দ্র"] as const;

export function officialValues(p: { startAt: Date; centre: string; room: string; meeting: string }): Values {
  return { date: dhakaDay(p.startAt), start: toDhakaInput(p.startAt).slice(11), centre: p.centre, room: p.room, meeting: p.meeting };
}

/** Digits, spaces and punctuation never cause a false mismatch. */
export const plainValue = (v: string) => toBangla(v).normalize("NFC").replace(/^কক্ষ/, "").replace(/[\s,।.()-]+/g, "").toLowerCase();

export type Compared = { field: Field; one: string; two: string; office: string; state: "ok" | "mismatch" | "review" };
/** Two people agreeing is not enough. Both must also match the office, and a missing office value needs a person. */
export function compare(office: Values, one: Values, two: Values): Compared[] {
  return FIELD_KEYS.map((field) => {
    const [o, a, b] = [office[field], one[field], two[field]].map(plainValue);
    return { field, one: one[field], two: two[field], office: office[field], state: !o ? "review" : a === o && b === o ? "ok" : "mismatch" };
  });
}

export function showValue(field: Field, v: string): string {
  if (!v) return "জানানো হয়নি";
  if (field === "date") return isDay(v) ? showDay(v) : v;
  if (field === "start") return /^\d\d:\d\d$/.test(v) ? showTime(new Date(`2026-01-01T${v}:00+06:00`)) : v;
  return field === "room" ? toBangla(v) : v;
}
