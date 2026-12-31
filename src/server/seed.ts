import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/domain/demo";
import { DAY, addDays, dhakaDay } from "@/domain/format";
import type { Db, Queryable } from "./db";
import { hashPassword } from "./passwords";

const ORGS = [
  { code: "A", name: "স্কুল ক (কাল্পনিক)", kind: "school", label: "সাভার শাখা", visit: "মূল গেট দিয়ে ঢুকে বাঁ দিকে অফিস। অফিস নিচতলায়।" },
  { code: "B", name: "স্কুল খ (কাল্পনিক)", kind: "school", label: "সাভার শাখা", visit: "গেটে “ভর্তি সহায়তা” লেখা ডেস্ক আছে। ছবি দেখিয়েও কথা বলা যায়।" },
  { code: "C", name: "পুনর্বাসন কেন্দ্র গ (কাল্পনিক)", kind: "rehab", label: "সাভার কেন্দ্র", visit: "আগে সময় নিয়ে আসতে হয়।" },
  { code: "D", name: "শিক্ষা সহায়তা ঘ (কাল্পনিক)", kind: "ngo", label: "সাভার কেন্দ্র", visit: "শনি থেকে বৃহস্পতি, সকাল ১০টা থেকে বিকেল ৪টা। কাগজপত্র বা ফোন ছাড়াই আসা যায়।" },
];

type SeedService = {
  code: string; branch: string; kind: string; title: string; summary: string; ages: [number, number];
  supports: string[]; languages: string[]; schedule: string; fee: number | null; period: "month" | "once";
  capacity?: "open" | "waitlist"; capacityAge?: number; validFor?: number;
};

const SERVICES: SeedService[] = [
  { code: "A1", branch: "A", kind: "education", title: "সাধারণ ক্লাস, ছবির সহায়তাসহ", summary: "সবার সঙ্গে একই ক্লাস। শিক্ষক ছবির কার্ড ব্যবহার করেন।", ages: [6, 12], supports: ["picture"], languages: ["bn"], schedule: "রবি থেকে বৃহস্পতি, সকাল ৮টা–১২টা", fee: 300, period: "month" },
  { code: "A2", branch: "A", kind: "materials", title: "ব্রেইল বই", summary: "ব্রেইল পাঠ্যবই ধার নেওয়ার ব্যবস্থা।", ages: [6, 16], supports: ["braille"], languages: ["bn"], schedule: "কর্মদিবসে সংগ্রহ", fee: null, period: "once", capacityAge: 8 },
  { code: "B1", branch: "B", kind: "education", title: "ছবি দিয়ে শেখার ছোট ক্লাস", summary: "ছোট দলে বিশেষায়িত ক্লাস। যাতায়াতের ব্যবস্থা আছে কি না জানা নেই।", ages: [6, 10], supports: ["picture"], languages: ["bn"], schedule: "রবি থেকে বৃহস্পতি, দুপুর ১টা–৪টা", fee: 450, period: "month" },
  { code: "B2", branch: "B", kind: "scribe", title: "পরীক্ষার শ্রুতিলেখক সহায়তা", summary: "শ্রুতিলেখক খুঁজে অনুরোধ পাঠান। স্কুল তাঁর সঙ্গে কথা বলে উত্তর দেয়।", ages: [10, 17], supports: [], languages: ["bn"], schedule: "পরীক্ষার তারিখ অনুযায়ী", fee: 0, period: "once" },
  { code: "C1", branch: "C", kind: "therapy", title: "যোগাযোগে সহায়তা", summary: "কথা, ছবি বা ইশারায় যোগাযোগের অনুশীলন। এটি চিকিৎসার পরামর্শ নয়।", ages: [3, 12], supports: ["picture"], languages: ["bn"], schedule: "আগে সময় নিয়ে", fee: null, period: "once", validFor: -1 },
  { code: "C2", branch: "C", kind: "therapy", title: "চলাচলে সহায়তা", summary: "চলাফেরা ও সহায়ক যন্ত্র ব্যবহারের অনুশীলন। এটি চিকিৎসার পরামর্শ নয়।", ages: [5, 17], supports: [], languages: ["bn"], schedule: "আগে সময় নিয়ে", fee: 150, period: "once", capacity: "waitlist" },
  { code: "D1", branch: "D", kind: "reentry", title: "নমনীয় সময়ে আবার পড়া শুরু", summary: "পড়া থেমে গেলে বা পথে থাকলেও শুরু করা যায়। ফোন, ঠিকানা বা সনদ লাগে না।", ages: [6, 17], supports: ["flexible"], languages: ["bn"], schedule: "সকাল বা বিকেল, নিজের সুবিধামতো", fee: 0, period: "month" },
  { code: "D2", branch: "D", kind: "fee_help", title: "শিক্ষার খরচে সহায়তার খোঁজ", summary: "কোন সহায়তার জন্য আবেদন করা যায় তা জানানো হয়। আবেদন করলেই টাকা পাওয়া নিশ্চিত নয়।", ages: [6, 17], supports: [], languages: ["bn"], schedule: "কর্মদিবসে", fee: 0, period: "once" },
];

/** Busy days are counted from the day the demo was last reset. */
const SCRIBES = [
  { code: "শ্রু-০১", level: "8", languages: ["bn"], subjects: "বাংলা, সমাজবিজ্ঞান", busy: [] },
  { code: "শ্রু-০২", level: "8", languages: ["bn", "en"], subjects: "ইংরেজি, বিজ্ঞান", busy: [] },
  { code: "শ্রু-০৩", level: "7", languages: ["bn"], subjects: "গণিত, বিজ্ঞান", busy: [7] },
  { code: "শ্রু-০৪", level: "10", languages: ["bn", "en"], subjects: "সব বিষয়", busy: [] },
  { code: "শ্রু-০৫", level: "6", languages: ["bn"], subjects: "বাংলা, ধর্ম", busy: [] },
  { code: "শ্রু-০৬", level: "hsc", languages: ["bn", "en"], subjects: "পদার্থ, উচ্চতর গণিত", busy: [] },
];

const BUSY_WINDOW = Array.from({ length: 8 }, (_, week) => week * 7);

/** Puts the fictional services, scribes and dates back to their starting state. */
async function writeCatalogue(q: Queryable, now: Date) {
  const today = dhakaDay(now);
  for (const o of ORGS) {
    const found = await q.query<{ id: string }>("select org_id as id from branches where code = $1", [o.code]);
    const org = found[0] ?? (await q.query<{ id: string }>(
      "insert into organizations(name, kind, identity_state, source_ref, reviewed_on) values ($1,$2,'verified','ডেমো তথ্য',$3) returning id",
      [o.name, o.kind, today]))[0]!;
    await q.query("update organizations set name = $2, identity_state = 'verified', reviewed_on = $3 where id = $1", [org.id, o.name, today]);
    await q.query(
      `insert into branches(org_id, code, label, area, contact_hint, visit_note, mandate_state, mandate_until)
       values ($1,$2,$3,'savar','প্রতিষ্ঠানের সহায়তা ডেস্ক',$4,'active',$5)
       on conflict (code) do update set visit_note = excluded.visit_note, mandate_state = 'active', mandate_until = excluded.mandate_until`,
      [org.id, o.code, o.label, o.visit, addDays(today, 60)]);
  }
  await q.query("delete from service_checks");
  for (const s of SERVICES) {
    const [row] = await q.query<{ id: string }>(
      `insert into services(branch_id, code, kind, title, summary, min_age, max_age, supports, missing, languages, schedule, fee_bdt, fee_period, capacity, capacity_at, updated_at)
       select id, $2,$3,$4,$5,$6,$7,$8,'{}',$9,$10,$11,$12,$13,$14,$15 from branches where code = $1
       on conflict (code) do update set title = excluded.title, summary = excluded.summary, min_age = excluded.min_age,
         max_age = excluded.max_age, supports = excluded.supports, missing = excluded.missing, languages = excluded.languages,
         schedule = excluded.schedule, fee_bdt = excluded.fee_bdt, fee_period = excluded.fee_period,
         capacity = excluded.capacity, capacity_at = excluded.capacity_at, public = true, updated_at = excluded.updated_at
       returning id`,
      [s.branch, s.code, s.kind, s.title, s.summary, s.ages[0], s.ages[1], s.supports, s.languages, s.schedule, s.fee, s.period,
        s.capacity ?? "open", new Date(now.getTime() - (s.capacityAge ?? 1) * DAY), now]);
    await q.query(
      "insert into service_checks(service_id, status, evidence_ref, scope, checked_at, valid_until) values ($1,'verified','ডেমো প্রমাণপত্র','শুধু এই সেবা',$2,$3)",
      [row!.id, new Date(now.getTime() - DAY), addDays(today, s.validFor ?? 30)]);
  }
  for (const s of SCRIBES) {
    const busy = s.busy.flatMap((d) => BUSY_WINDOW.map((w) => addDays(today, d + w)));
    await q.query(
      `insert into scribes(branch_id, code, level, languages, subjects, area, busy_on)
       select id, $1,$2,$3,$4,'savar',$5 from branches where code = 'B'
       on conflict (code) do update set level = excluded.level, languages = excluded.languages,
         subjects = excluded.subjects, busy_on = excluded.busy_on, active = true`,
      [s.code, s.level, s.languages, s.subjects, busy]);
  }
}

async function writeAccounts(q: Queryable) {
  const hash = await hashPassword(DEMO_PASSWORD);
  for (const a of DEMO_ACCOUNTS) {
    await q.query(
      `insert into profiles(username, password_hash, alias, role, branch_id)
       values ($1,$2,$3,$4,(select id from branches where code = $5))
       on conflict (username) do update set alias = excluded.alias, active = true`,
      [a.username, hash, a.alias, a.role, a.branch]);
  }
}

/** Clears only requests made in the demo. Accounts and sign-ins stay. */
export async function resetDemo(db: Db, now: Date) {
  await db.tx(async (q) => {
    await q.query("select pg_advisory_xact_lock(20261231)");
    await q.query("delete from cases");
    await writeCatalogue(q, now);
    await writeAccounts(q);
  });
}

export async function seedIfEmpty(db: Db, now: Date): Promise<boolean> {
  const [row] = await db.query<{ n: number }>("select count(*)::int as n from services");
  if (row!.n > 0) return false;
  await resetDemo(db, now);
  return true;
}
