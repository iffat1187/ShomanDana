import type { Role } from "@/domain/demo";

export const PUBLIC_NAV: [string, string][] = [["/", "সেবা খুঁজুন"], ["/scribes", "শ্রুতিলেখক"], ["/docs", "ব্যবহার ও পরীক্ষা"]];

export const ROLE_NAV: Record<Role, [string, string][]> = {
  family: [["/cases", "আমার অনুরোধ"]],
  staff: [["/inbox", "অনুরোধের তালিকা"]],
  admin: [["/admin", "পরিচালনা"]],
};
