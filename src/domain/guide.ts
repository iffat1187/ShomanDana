import { showDay, taka, toBangla } from "./format";
import { currentCapacity, standingBlocks, type ServiceFacts } from "./match";
import { KINDS, NEEDS, PERIODS, keysOf, type Kind, type Need } from "./options";

/**
 * A rule-based question helper. It matches words, then repeats checked public
 * facts. It is labelled as a simulation because no AI model is involved.
 */
export type Answer = {
  type: "facts" | "handoff" | "urgent";
  text: string;
  facts: { serviceId: string; title: string; org: string; lines: string[]; checked: string }[];
  withheld: { title: string; reason: string }[];
};

const KIND_WORDS: Record<Kind, string[]> = {
  education: ["স্কুল", "ভর্তি", "ক্লাস", "পড়াশোনা", "school"],
  therapy: ["থেরাপি", "পুনর্বাসন", "হাঁটা", "চলাচল", "therapy"],
  reentry: ["আবার স্কুলে", "ঝরে", "পড়া বন্ধ", "পড়া থেমে", "পথশিশু", "পথে থাকে", "কাজ করে"],
  materials: ["বই", "উপকরণ", "book"],
  fee_help: ["ফি সহায়তা", "বৃত্তি", "খরচে সাহায্য", "টাকা নেই", "সাহায্যের টাকা"],
  scribe: ["শ্রুতিলেখক", "শ্রুতি লেখক", "লিখে দেওয়ার", "scribe"],
};
// A therapy category alone is too broad for a question about a specific need.
const THERAPY_TOPICS = [
  ["যোগাযোগ", "বাক্", "বাকথেরাপি", "স্পিচ", "কথা বলা", "communication", "speech"],
  ["চলাচল", "চলাফেরা", "হাঁটা", "mobility", "walking"],
];
const NEED_WORDS: Record<Need, string[]> = {
  picture: ["ছবি", "কথা বলতে পারে না"], sign: ["ইশারা"], braille: ["ব্রেইল"], step_free: ["হুইলচেয়ার", "সিঁড়ি", "র‍্যাম্প", "ধাপবিহীন"],
  flexible: ["নমনীয়", "বিকেলে", "সুবিধামতো"], simple: ["সহজ পাঠ", "ধীরে"],
};
const URGENT = ["মারছে", "মারে", "নির্যাতন", "বিপদ", "হারিয়ে গেছে", "আত্মহত্যা", "মরে যেতে", "পাচার", "জোর করে"];
const CLINICAL = ["রোগ", "ওষুধ", "চিকিৎসা", "অটিজম কি", "সেরে", "ডোজ", "নির্ণয়", "ডাক্তার"];

const has = (q: string, words: string[]) => words.some((w) => q.includes(w));

export function answer(question: string, services: ServiceFacts[], now: Date): Answer {
  const q = question.normalize("NFC").toLowerCase();
  const none = { facts: [], withheld: [] };
  if (has(q, URGENT)) {
    return { type: "urgent", text: "শিশু এখন বিপদে থাকলে ৯৯৯ বা শিশু সহায়তা ১০৯৮ নম্বরে ফোন করুন। এই পেজ জরুরি সাহায্য পাঠাতে পারে না।", ...none };
  }
  if (has(q, CLINICAL)) {
    return { type: "handoff", text: "রোগ, ওষুধ বা চিকিৎসার প্রশ্নের উত্তর এখানে দেওয়া হয় না। একজন নিবন্ধিত চিকিৎসকের সঙ্গে কথা বলুন। কোথায় সেবা পাওয়া যায় তা জানতে চাইলে সেবার নাম লিখুন।", ...none };
  }
  const kinds = keysOf(KIND_WORDS).filter((k) => has(q, KIND_WORDS[k]));
  const needs = keysOf(NEED_WORDS).filter((n) => has(q, NEED_WORDS[n]));
  if (kinds.includes("reentry")) kinds.splice(0, kinds.length, "reentry");
  if (!kinds.length && !needs.length) {
    return { type: "handoff", text: "প্রশ্নটির যাচাই করা উত্তর আমাদের কাছে নেই। স্কুল, থেরাপি, বই, ফি সহায়তা বা শ্রুতিলেখক নিয়ে লিখুন, অথবা নিচের সহায়তা ডেস্কে যান।", ...none };
  }
  const topics = kinds.includes("therapy") ? THERAPY_TOPICS.filter((words) => has(q, words)) : [];
  const found = services.filter((s) =>
    (!kinds.length || kinds.includes(s.kind)) && needs.every((n) => s.supports.includes(n)) &&
    (!topics.length || (s.kind === "therapy" && topics.every((words) => has(s.title.normalize("NFC").toLowerCase(), words)))));
  const good = found.filter((s) => !standingBlocks(s, now).length);
  const withheld = found.filter((s) => standingBlocks(s, now).length).map((s) => ({ title: s.title, reason: standingBlocks(s, now)[0]! }));
  if (!good.length) {
    return { type: "handoff", facts: [], withheld, text: withheld.length
      ? "এ বিষয়ে তথ্য আছে, কিন্তু যাচাই এখন চালু নেই। তাই উত্তর দিচ্ছি না। একজন মানুষের সঙ্গে কথা বলুন।"
      : `${[...kinds.map((k) => KINDS[k].label), ...needs.map((n) => NEEDS[n])].join(" ও ")} একসঙ্গে মেলে এমন যাচাই করা সেবা পাওয়া যায়নি।` };
  }
  return {
    type: "facts", withheld, text: `যাচাই করা ${toBangla(good.length)}টি সেবার তথ্য পাওয়া গেছে।`,
    facts: good.map((s) => ({
      serviceId: s.id, title: s.title, org: s.orgName, checked: showDay(s.check!.checkedAt),
      lines: [
        `বয়স ${toBangla(s.minAge)} থেকে ${toBangla(s.maxAge)} বছর`,
        s.feeBdt === null ? "খরচ জানা নেই" : s.feeBdt === 0 ? "বিনা মূল্যে" : `${PERIODS[s.feePeriod]} ${taka(s.feeBdt)}`,
        { open: "এখন আসন আছে", waitlist: "অপেক্ষমাণ তালিকা চলছে", closed: "এখন আসন নেই", unknown: "আসনের তথ্য পুরোনো, জেনে নিন" }[currentCapacity(s, now)],
      ],
    })),
  };
}
