import type { Kind, Period } from "./options";

export type CostLine = { label: string; kind: "cost" | "support"; amount: number | null; period: Period; confirmed: boolean };
export type CostTotal = { cost: number; support: number; needed: number; pending: number; unknown: string[] };

/**
 * Totals for one period. Monthly and one-time money are never added together,
 * support counts only once it is confirmed, and missing prices stay visible.
 */
export function totalFor(lines: CostLine[], period: Period): CostTotal {
  const mine = lines.filter((l) => l.period === period);
  const sum = (xs: CostLine[]) => xs.reduce((n, l) => n + (l.amount ?? 0), 0);
  const cost = sum(mine.filter((l) => l.kind === "cost"));
  const support = sum(mine.filter((l) => l.kind === "support" && l.confirmed));
  return {
    cost, support, needed: Math.max(0, cost - support),
    pending: sum(mine.filter((l) => l.kind === "support" && !l.confirmed)),
    unknown: mine.filter((l) => l.kind === "cost" && l.amount === null).map((l) => l.label),
  };
}

/** Fictional parent groups. Joining happens through the listed desk, never by publishing a child's profile. */
export const PARENT_GROUPS: { name: string; kinds: Kind[]; when: string; via: string }[] = [
  { name: "প্রতিবন্ধী শিশুর অভিভাবক আড্ডা, সাভার", kinds: ["education", "therapy", "materials"], when: "মাসের প্রথম শুক্রবার, বিকেল ৪টা", via: "স্কুল খ-এর সহায়তা ডেস্ক" },
  { name: "আবার স্কুলে: মা-বাবার দল", kinds: ["reentry", "fee_help"], when: "প্রতি মঙ্গলবার, সকাল ১১টা", via: "শিক্ষা সহায়তা ঘ-এর ডেস্ক" },
  { name: "পরীক্ষার্থীর পরিবার", kinds: ["scribe", "education"], when: "পরীক্ষার আগের দুই মাস, শনিবার সকালে", via: "স্কুল খ-এর সহায়তা ডেস্ক" },
];

export const VISIT_QUESTIONS: Record<Kind, string[]> = {
  education: ["ক্লাসে কতজন শিশু, আর সাহায্যের জন্য কে থাকেন?", "বেতন ছাড়া আর কী কী খরচ আছে?", "শৌচাগার ও ক্লাসে একা যাওয়া যাবে কি?", "শিশুর কষ্ট হলে আমাকে কীভাবে জানাবেন?"],
  therapy: ["প্রতিবারের খরচ কত, আর মোট কতবার আসতে হতে পারে?", "বাড়িতে কী অনুশীলন করব তা শিখিয়ে দেবেন?", "যিনি শেখাবেন তাঁর নিবন্ধন দেখতে পারি?"],
  reentry: ["কোন ক্লাস থেকে শুরু করা যাবে?", "কাজ বা থাকার জায়গার কারণে সময় বদলানো যাবে?", "সনদ না থাকলে কী করতে হবে?"],
  materials: ["কত দিনের জন্য ধার নেওয়া যায়?", "হারালে বা নষ্ট হলে কী হবে?"],
  fee_help: ["কারা আবেদন করতে পারেন?", "কবে সিদ্ধান্ত জানা যাবে?", "আবেদনে টাকা লাগে কি?"],
  scribe: ["পরীক্ষার আগে কবে অনুশীলন করা যাবে?", "শ্রুতিলেখক না এলে কে আসবেন?", "বোর্ডের অনুমোদনের কাগজ কে জমা দেবেন?"],
};
