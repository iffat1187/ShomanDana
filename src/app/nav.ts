import type { Role } from "@/domain/demo";

export const PUBLIC_NAV: [string, string][] = [["/", "সেবা খুঁজুন"], ["/scribes", "শ্রুতিলেখক"], ["/resources", "উপকরণ"], ["/guide", "প্রশ্ন করুন"], ["/docs", "ব্যবহার ও পরীক্ষা"]];

export const ROLE_NAV: Record<Role, [string, string][]> = {
  family: [["/cases", "আমার অনুরোধ"], ["/plan", "পরিকল্পনা"]],
  staff: [["/inbox", "অনুরোধের তালিকা"]],
  admin: [["/admin", "পরিচালনা"]],
  worker: [["/work", "আমার কাজ"]],
  verifier: [["/review", "যাচাই"]],
  safety: [["/safety", "অভিযোগ"]],
};
