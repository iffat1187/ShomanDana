/** Every code the app stores, with the Bangla words people see. */

export const KINDS = {
  education: { label: "স্কুল ও শিক্ষা", hint: "সাধারণ বা বিশেষায়িত ক্লাস" },
  therapy: { label: "থেরাপি ও পুনর্বাসন", hint: "যোগাযোগ বা চলাচলে সহায়তা" },
  reentry: { label: "আবার স্কুলে ফেরা", hint: "পড়া থেমে গেলে বা পথে থাকলে" },
  materials: { label: "বই ও উপকরণ", hint: "ব্রেইল ও শেখার উপকরণ" },
  fee_help: { label: "শিক্ষার খরচে সাহায্য", hint: "ফি সহায়তার খোঁজ" },
  scribe: { label: "শ্রুতিলেখক", hint: "পরীক্ষায় লিখে দেওয়ার মানুষ" },
} as const;
export type Kind = keyof typeof KINDS;

export const NEEDS = {
  picture: "ছবি দিয়ে যোগাযোগ",
  sign: "বাংলা ইশারা ভাষা",
  braille: "ব্রেইল",
  step_free: "ধাপবিহীন প্রবেশ",
  flexible: "নমনীয় সময়",
  simple: "সহজ ও ধীর পাঠ",
} as const;
export type Need = keyof typeof NEEDS;

export const AREAS = { savar: "সাভার", ashulia: "আশুলিয়া", dhamrai: "ধামরাই", mirpur: "মিরপুর" } as const;
export type Area = keyof typeof AREAS;

export const PERIODS = { month: "মাসে", once: "একবারে" } as const;
export type Period = keyof typeof PERIODS;

export const LANGUAGES = { bn: "বাংলা", en: "ইংরেজি" } as const;
export type Language = keyof typeof LANGUAGES;

export const STUDENT_LEVELS = {
  "6": "ষষ্ঠ শ্রেণি",
  "7": "সপ্তম শ্রেণি",
  "8": "অষ্টম শ্রেণি",
  "9": "নবম শ্রেণি",
  ssc: "এসএসসি",
  hsc: "এইচএসসি",
} as const;
export type StudentLevel = keyof typeof STUDENT_LEVELS;

export const SCRIBE_LEVELS = {
  "5": "পঞ্চম শ্রেণি",
  "6": "ষষ্ঠ শ্রেণি",
  "7": "সপ্তম শ্রেণি",
  "8": "অষ্টম শ্রেণি",
  "9": "নবম শ্রেণি",
  "10": "দশম শ্রেণি",
  hsc: "এইচএসসি",
} as const;
export type ScribeLevel = keyof typeof SCRIBE_LEVELS;

export const DECLINE_REASONS = {
  full: "আসন পূর্ণ",
  unsuitable: "এই প্রয়োজনে সেবাটি উপযুক্ত নয়",
  scribe_unavailable: "এই শ্রুতিলেখক সেদিন পারবেন না",
  other: "এখন সাহায্য সম্ভব নয়",
} as const;
export type DeclineReason = keyof typeof DECLINE_REASONS;

export const CASE_STATES = {
  waiting: "উত্তরের অপেক্ষা",
  visit: "সাক্ষাতের প্রস্তাব এসেছে",
  needs_option: "বিকল্প দরকার",
  started: "সেবা শুরু হয়েছে",
} as const;
export type CaseState = keyof typeof CASE_STATES;

export const REFERRAL_STATES = {
  sent: "পাঠানো হয়েছে",
  offered: "সাক্ষাতের প্রস্তাব",
  declined: "সাহায্য সম্ভব হয়নি",
  revoked: "অনুমতি তুলে নেওয়া হয়েছে",
  expired: "অনুমতির মেয়াদ শেষ",
  received: "পরিবার নিশ্চিত করেছে",
  unmet: "সেবা শুরু হয়নি",
} as const;
export type ReferralState = keyof typeof REFERRAL_STATES;

export const SHARED_FIELDS = {
  age_band: "বয়সের পরিসর",
  needs: "প্রয়োজনীয় সুবিধা",
  exam_on: "পরীক্ষার তারিখ",
  writing_language: "লেখার ভাষা",
  student_level: "শিক্ষার্থীর শ্রেণি",
  scribe: "পছন্দের শ্রুতিলেখক",
} as const;
export type SharedField = keyof typeof SHARED_FIELDS;

export function keysOf<T extends object>(o: T): [keyof T & string, ...(keyof T & string)[]] {
  return Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
}

export function ageBand(age: number): string {
  if (age <= 5) return "০–৫ বছর";
  if (age <= 10) return "৬–১০ বছর";
  if (age <= 14) return "১১–১৪ বছর";
  return "১৫–১৭ বছর";
}
