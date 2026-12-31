/** Public sample logins. They open fictional records only, so they are shown on /docs. */
export const DEMO_PASSWORD = "dana-demo-2026";

export const DEMO_ACCOUNTS = [
  { username: "family1", alias: "মীনার পরিবার", role: "family", branch: null, use: "মূল গল্প: স্কুল খোঁজা, বিকল্প, নিশ্চিত করা" },
  { username: "family2", alias: "আরিফের পরিবার", role: "family", branch: null, use: "শ্রুতিলেখক খোঁজা, আর অন্যের তথ্য দেখা যায় না তা পরীক্ষা" },
  { username: "school-a", alias: "স্কুল ক-এর কর্মী", role: "staff", branch: "A", use: "“আসন পূর্ণ” জানানো" },
  { username: "school-b", alias: "স্কুল খ-এর কর্মী", role: "staff", branch: "B", use: "সাক্ষাতের সময় দেওয়া, শ্রুতিলেখকের অনুরোধ" },
  { username: "learning-d", alias: "শিক্ষা সহায়তা ঘ-এর কর্মী", role: "staff", branch: "D", use: "স্কুলে ফেরা ও ফি সহায়তার উত্তর" },
  { username: "admin", alias: "ডেমো পরিচালক", role: "admin", branch: null, use: "ফলাফলের সংখ্যা দেখা, ডেমো আবার শুরু করা" },
] as const;

export type Role = (typeof DEMO_ACCOUNTS)[number]["role"];
