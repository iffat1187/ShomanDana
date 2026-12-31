import { toBangla } from "./format";

export const READY = { none: "শ্রুতিলেখক চাওয়া হয়নি", nobody: "শ্রুতিলেখক পাওয়া যায়নি", risk: "ঝুঁকি আছে", ready: "প্রস্তুত" } as const;
export type Ready = keyof typeof READY;

export type Condition = { text: string; owner: string; office: boolean };
export type DayFacts = {
  accepted: boolean; seen: boolean; asked: boolean; pendingSupports: number; primary: "approved" | "waiting" | null; standby: boolean;
  agreed: boolean; note: "none" | "old" | "sent" | "seen";
};

/** Ready means the paperwork is settled. It never says that anyone has arrived. */
export function readiness(f: DayFacts): { state: Ready; missing: Condition[]; advice: string[] } {
  const missing: Condition[] = [];
  const need = (ok: boolean, text: string, owner: string, office = false) => { if (!ok) missing.push({ text, owner, office }); };
  need(f.accepted, "আবেদন এখনো গ্রহণ হয়নি", "পরীক্ষা অফিস", true);
  need(f.seen, "বদলানো বিজ্ঞপ্তি দেখা হয়নি", "পরীক্ষার্থী");
  need(f.pendingSupports === 0, `${toBangla(f.pendingSupports)}টি সুবিধার উত্তর বাকি`, "পরীক্ষা অফিস", true);
  if (f.asked) {
    need(f.primary !== null, "প্রধান শ্রুতিলেখক নেই", "পরীক্ষা অফিস", true);
    need(f.primary !== "waiting", "প্রধান শ্রুতিলেখকের উত্তর বা অনুমোদন বাকি", "শ্রুতিলেখক ও পরীক্ষা অফিস", true);
    if (f.primary === "approved") need(f.agreed, "নির্ভুল যাচাইয়ে দুজনের নিশ্চিত করা বাকি", "পরীক্ষার্থী ও শ্রুতিলেখক");
  }
  need(f.note !== "none", "কেন্দ্রকে লিখিত নোটিশ পাঠানো হয়নি", "পরীক্ষা অফিস", true);
  need(f.note !== "old", "কেন্দ্রের নোটিশ পুরোনো হয়ে গেছে", "পরীক্ষা অফিস", true);
  const state: Ready = !f.asked ? "none" : f.primary === null ? "nobody" : missing.length ? "risk" : "ready";
  return { state, missing, advice: [...(f.asked && !f.standby ? ["অনুমোদিত বিকল্প শ্রুতিলেখক নেই"] : []), ...(f.note === "sent" ? ["কেন্দ্র এখনো নোটিশ দেখেনি"] : [])] };
}

export const HELP = {
  no_scribe: { label: "শ্রুতিলেখক পাচ্ছি না", wait: 24 }, support: { label: "সুবিধার উত্তর পাচ্ছি না", wait: 24 }, absent: { label: "সহায়তা কেন্দ্রে আসেনি", wait: 0.5 },
  route: { label: "কেন্দ্র বা পথ বুঝতে পারছি না", wait: 24 }, missed: { label: "পরীক্ষায় সহায়তা পাইনি, অভিযোগ", wait: 168 }, other: { label: "অন্য কিছু", wait: 24 },
} as const;
export type HelpKind = keyof typeof HELP;

export const RECIPIENTS = { guardian: "অভিভাবক", teacher: "স্কুলের শিক্ষক" } as const;
export type Recipient = keyof typeof RECIPIENTS;
/** The whole message. No place, no time of travel, nothing about support. */
export const ARRIVAL_TEXT = "আপনার পরীক্ষার্থী পৌঁছেছে। চিন্তা করবেন না।";

export const OUTCOMES = { passed: "উত্তীর্ণ", again: "আবার দিতে হবে", waiting: "ফলের অপেক্ষায়" } as const;
export type Outcome = keyof typeof OUTCOMES;
export const NEXT = { interview: "সাক্ষাৎকার", subjects: "বিষয় বেছে নেওয়া", admission: "ভর্তি", again: "আবার পরীক্ষা", recheck: "ফল পুনর্নিরীক্ষা" } as const;
export type NextKind = keyof typeof NEXT;

export const SMALL_GROUP = 5;
export type ShiftCount = { shift: string; language: string; asked: number; covered: number; attended: number };
/** Groups under five are merged into one line, and that line is hidden too when it stays small. */
export function safeCounts(rows: ShiftCount[]): { shown: ShiftCount[]; hidden: boolean } {
  const small = rows.filter((r) => r.asked < SMALL_GROUP), shown = rows.filter((r) => r.asked >= SMALL_GROUP);
  const rest = small.reduce((a, r) => ({ ...a, asked: a.asked + r.asked, covered: a.covered + r.covered, attended: a.attended + r.attended }), { shift: "বাকি সব শিফট", language: "সব ভাষা", asked: 0, covered: 0, attended: 0 });
  return rest.asked >= SMALL_GROUP ? { shown: [...shown, rest], hidden: false } : { shown, hidden: small.length > 0 };
}

const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const latin = (s: string) => s.normalize("NFC").replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
const NUKTA = MONTHS.map((m) => m.normalize("NFC"));

export type Draft = { subject: string; day: string; start: string; end: string; place: string };
/** Reads one exam per line. Whatever it cannot find stays empty for the person to fill in. */
export function readRoutine(text: string): Draft[] {
  return text.split(/\n/).map((l) => latin(l).trim()).filter(Boolean).slice(0, 20).map((line) => {
    let rest = line, day = "";
    const word = new RegExp(`(\\d{1,2})\\s*(${NUKTA.join("|")})[,\\s]*(\\d{4})`).exec(rest), plain = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(rest);
    const put = (d: string, m: number, y: string) => { const v = `${y}-${String(m).padStart(2, "0")}-${d.padStart(2, "0")}`; const at = new Date(`${v}T00:00:00Z`); return !Number.isNaN(at.getTime()) && at.toISOString().startsWith(v) ? v : ""; };
    if (word) { day = put(word[1]!, NUKTA.indexOf(word[2]!) + 1, word[3]!); rest = rest.replace(word[0], ","); }
    else if (plain) { day = put(plain[1]!, Number(plain[2]), plain[3]!); rest = rest.replace(plain[0], ","); }
    const times: string[] = [];
    rest = rest.replace(/(সকাল|দুপুর|বিকেল|বিকাল|সন্ধ্যা)?\s*(\d{1,2})(?::(\d{2}))?\s*(?:টা|টায়)?/g, (all, part: string | undefined, h: string, m: string | undefined) => {
      const known = part || m || /টা/.test(all);
      let hour = Number(h);
      if (!known || hour > 23 || Number(m ?? 0) > 59 || times.length === 2) return all;
      if (hour < 12 && (part === "বিকেল" || part === "বিকাল" || part === "সন্ধ্যা" || (part === "দুপুর" && hour < 6))) hour += 12;
      // "সকাল ১০টা থেকে ১টা" ends after noon.
      if (!part && times[0] && `${String(hour).padStart(2, "0")}:00` <= times[0] && hour < 12) hour += 12;
      times.push(`${String(hour).padStart(2, "0")}:${m ?? "00"}`);
      return ",";
    });
    const parts = rest.split(/[,;|।]|থেকে|\s[-–]\s/).map((s) => s.replace(/^[\s.:–-]+|[\s.:–-]+$/g, "")).filter(Boolean);
    return { subject: toBangla(parts[0] ?? ""), day, start: times[0] ?? "", end: times[1] ?? "", place: toBangla(parts.slice(1).join(", ")) };
  });
}
