import type { Role } from "@/domain/demo";

type Links = [string, string][];
const DOCS: Links = [["/docs", "ব্যবহার ও পরীক্ষা"]];
const HELP: Links = [["/resources", "উপকরণ"], ["/guide", "প্রশ্ন করুন"]];

export const PUBLIC_NAV: Links = [["/", "সেবা খুঁজুন"], ["/scribes", "শ্রুতিলেখক"], ["/exams", "পরীক্ষা"], ...HELP, ...DOCS];

/** What each signed-in person needs, and nothing else. */
export const ROLE_NAV: Record<Role, Links> = {
  family: [["/cases", "আমার অনুরোধ"], ["/plan", "পরিকল্পনা"], ["/", "সেবা খুঁজুন"], ["/scribes", "শ্রুতিলেখক"], ...HELP, ...DOCS],
  staff: [["/inbox", "অনুরোধের তালিকা"], ["/", "সেবা খুঁজুন"], ...DOCS],
  worker: [["/work", "আমার কাজ"], ["/", "সেবা খুঁজুন"], ...HELP, ...DOCS],
  verifier: [["/review", "যাচাই"], ["/", "সেবা খুঁজুন"], ...DOCS],
  safety: [["/safety", "অভিযোগ"], ...DOCS],
  candidate: [["/exam-home", "আমার পরীক্ষা"], ["/calendar", "সময়সূচি"], ["/journey", "যাতায়াত"], ["/exams", "বিজ্ঞপ্তি"], ...HELP, ...DOCS],
  scribe: [["/scribe/invites", "আমন্ত্রণ"], ["/scribe/calendar", "আমার সময়"], ["/scribe/profile", "প্রোফাইল"], ...HELP, ...DOCS],
  officer: [["/office/review", "অফিসের কাজ"], ["/exams", "বিজ্ঞপ্তি"], ...DOCS],
  admin: [["/admin", "পরিচালনা"], ["/", "সেবা খুঁজুন"], ...DOCS],
};
