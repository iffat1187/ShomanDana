import type { Role } from "@/domain/demo";

type Links = [string, string][];
const DOCS: Links = [["/docs", "ব্যবহার ও পরীক্ষা"]];
const HELP: Links = [["/resources", "উপকরণ"], ["/guide", "প্রশ্ন করুন"]];

export const PUBLIC_NAV: Links = [["/", "সেবা খুঁজুন"], ["/institutions", "প্রতিষ্ঠান"], ["/map", "মানচিত্র"], ["/scribes", "শ্রুতিলেখক"], ["/exams", "পরীক্ষা"], ...HELP, ...DOCS];

/** What each signed-in person needs, and nothing else. */
export const ROLE_NAV: Record<Role, Links> = {
  family: [["/cases", "আমার সহায়তা"], ["/plan", "পরিকল্পনা"], ["/", "সেবা খুঁজুন"], ["/institutions", "প্রতিষ্ঠান"], ["/scribes", "শ্রুতিলেখক"], ...HELP, ...DOCS],
  staff: [["/inbox", "অনুরোধের তালিকা"], ["/", "সেবা খুঁজুন"], ...DOCS],
  worker: [["/work", "আমার কাজ"], ["/", "সেবা খুঁজুন"], ["/institutions", "প্রতিষ্ঠান"], ...HELP, ...DOCS],
  verifier: [["/review", "যাচাই"], ["/", "সেবা খুঁজুন"], ...DOCS],
  safety: [["/safety", "অভিযোগ"], ...DOCS],
  candidate: [["/exam-home", "আমার পরীক্ষা"], ["/calendar", "সময়সূচি"], ["/updates", "আপডেট"], ["/results", "ফল ও পরের ধাপ"], ["/help", "সাহায্য"], ["/exams", "বিজ্ঞপ্তি"], ...DOCS],
  scribe: [["/scribe/invites", "আমন্ত্রণ"], ["/scribe/calendar", "আমার সময়"], ["/scribe/profile", "প্রোফাইল"], ["/updates", "আপডেট"], ...HELP, ...DOCS],
  officer: [["/office/review", "অফিসের কাজ"], ["/updates", "আপডেট"], ["/exams", "বিজ্ঞপ্তি"], ...DOCS],
  centre: [["/centre", "আজকের তালিকা"], ["/updates", "আপডেট"], ...DOCS],
  admin: [["/admin", "পরিচালনা"], ["/", "সেবা খুঁজুন"], ...DOCS],
};
