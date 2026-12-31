/** Public sample logins. They open fictional records only, so they are shown on /docs. */
export const DEMO_PASSWORD = "dana-demo-2026";

export type Role = "family" | "staff" | "admin" | "worker" | "verifier" | "safety" | "candidate" | "scribe" | "officer" | "centre";

export const ROLES: Record<Role, string> = {
  family: "পরিবার", staff: "প্রতিষ্ঠানের কর্মী", worker: "সমাজকর্মী", verifier: "যাচাইকারী", safety: "সুরক্ষা কর্মকর্তা", candidate: "পরীক্ষার্থী", scribe: "শ্রুতিলেখক", officer: "পরীক্ষা কর্মকর্তা", centre: "কেন্দ্রের কর্মী", admin: "পরিচালক",
};

type Account = { username: string; alias: string; role: Role; branch: string | null; affiliated?: string; centre?: string; use: string };

export const DEMO_ACCOUNTS: Account[] = [
  { username: "family1", alias: "মীনার পরিবার", role: "family", branch: null, use: "মূল গল্প: স্কুল খোঁজা, বিকল্প, নিশ্চিত করা, সহায়তা পরিকল্পনা" },
  { username: "family2", alias: "আরিফের পরিবার", role: "family", branch: null, use: "শ্রুতিলেখক খোঁজা, আর অন্যের তথ্য দেখা যায় না তা পরীক্ষা" },
  { username: "school-a", alias: "স্কুল ক-এর কর্মী", role: "staff", branch: "A", use: "“আসন পূর্ণ” জানানো" },
  { username: "school-b", alias: "স্কুল খ-এর কর্মী", role: "staff", branch: "B", use: "সাক্ষাতের সময় দেওয়া, শ্রুতিলেখকের অনুরোধ" },
  { username: "rehab-c", alias: "পুনর্বাসন কেন্দ্র গ-এর কর্মী", role: "staff", branch: "C", use: "অপেক্ষমাণ তালিকা থেকে আসন খোলা" },
  { username: "learning-d", alias: "শিক্ষা সহায়তা ঘ-এর কর্মী", role: "staff", branch: "D", use: "স্কুলে ফেরা ও ফি সহায়তার উত্তর" },
  { username: "worker", alias: "সমাজকর্মী রুনা", role: "worker", branch: null, use: "ফোন ছাড়া শিশুর হয়ে খোঁজা, পরিবারের অনুমতি পাওয়া কাজ" },
  { username: "verifier", alias: "যাচাইকারী সেলিম", role: "verifier", branch: null, affiliated: "A", use: "প্রমাণ নবায়ন, ভুল তথ্যের অভিযোগ" },
  { username: "safety1", alias: "সুরক্ষা কর্মকর্তা ১", role: "safety", branch: null, use: "নিজের কাছে আসা গোপন অভিযোগ" },
  { username: "safety2", alias: "সুরক্ষা কর্মকর্তা ২", role: "safety", branch: null, use: "অন্যের অভিযোগ দেখা যায় না তা পরীক্ষা" },
  { username: "candidate1", alias: "পরীক্ষার্থী তানিয়া", role: "candidate", branch: null, use: "পরীক্ষার আবেদন, সময়সূচি, যাতায়াত, প্রবেশপত্র মেলানো" },
  { username: "candidate2", alias: "পরীক্ষার্থী সোহেল", role: "candidate", branch: null, use: "নতুন আবেদন শুরু, আর অন্যের আবেদন দেখা যায় না তা পরীক্ষা" },
  { username: "candidate3", alias: "পরীক্ষার্থী নাদিয়া", role: "candidate", branch: null, use: "আজকের পরীক্ষা: প্রস্তুতি, পৌঁছানোর খবর, সাহায্য চাওয়া" },
  { username: "scribe1", alias: "শ্রুতিলেখক শ্রু-০১", role: "scribe", branch: null, use: "ব্যস্ত সময় থাকলে আমন্ত্রণ আটকে যায় তা পরীক্ষা" },
  { username: "scribe2", alias: "শ্রুতিলেখক শ্রু-০২", role: "scribe", branch: null, use: "আমন্ত্রণে রাজি হওয়া, একটি দায়িত্ব ছাড়া" },
  { username: "scribe3", alias: "শ্রুতিলেখক শ্রু-০৫", role: "scribe", branch: null, use: "বিকল্প হিসেবে থাকা, পরে প্রধান হওয়া" },
  { username: "officer1", alias: "পরীক্ষা কর্মকর্তা ১", role: "officer", branch: null, use: "সুবিধার অনুমোদন, আবেদন দেখা, বিজ্ঞপ্তি বদলানো" },
  { username: "officer2", alias: "পরীক্ষা কর্মকর্তা ২", role: "officer", branch: null, use: "অন্য পরীক্ষার কাজ খোলা যায় না তা পরীক্ষা" },
  { username: "centre-n", alias: "উত্তর কেন্দ্রের কর্মী", role: "centre", branch: null, centre: "N", use: "আজকের হাজিরা, আর সহায়তা না এলে জানানো" },
  { username: "centre-s", alias: "দক্ষিণ কেন্দ্রের কর্মী", role: "centre", branch: null, centre: "S", use: "অন্য কেন্দ্রের তালিকা দেখা যায় না তা পরীক্ষা" },
  { username: "admin", alias: "ডেমো পরিচালক", role: "admin", branch: null, use: "ফলাফল ও সেবার ঘাটতি, অ্যাকাউন্ট, ডেমো আবার শুরু" },
];
