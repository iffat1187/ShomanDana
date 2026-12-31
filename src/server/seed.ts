import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/domain/demo";
import { DAY, addDays, dhakaDay } from "@/domain/format";
import type { Db, Queryable } from "./db";
import { writeExams } from "./seed-exams";
import { hashPassword } from "./passwords";

const ORGS = [
  { code: "A", name: "স্কুল ক (কাল্পনিক)", kind: "school", label: "সাভার শাখা", visit: "মূল গেট দিয়ে ঢুকে বাঁ দিকে অফিস। অফিস নিচতলায়।", entrance: "মূল গেটে ধাপ নেই, দরজা ৯০ সেন্টিমিটার চওড়া", route: "বাসস্ট্যান্ড থেকে পাকা রাস্তা, শেষ ৫০ মিটার ইট বিছানো", toilet: null },
  { code: "B", name: "স্কুল খ (কাল্পনিক)", kind: "school", label: "সাভার শাখা", visit: "গেটে “ভর্তি সহায়তা” লেখা ডেস্ক আছে। ছবি দেখিয়েও কথা বলা যায়।", entrance: "পাশের গেটে ঢালু পথ, মূল গেটে দুটি ধাপ", route: "প্রধান সড়ক থেকে রিকশায় ৫ মিনিট, রাস্তা পাকা", toilet: "নিচতলায়, দরজা চওড়া, ধরার হাতল আছে" },
  { code: "C", name: "পুনর্বাসন কেন্দ্র গ (কাল্পনিক)", kind: "rehab", label: "সাভার কেন্দ্র", visit: "আগে সময় নিয়ে আসতে হয়।", entrance: "ঢালু পথ ও হাতল আছে", route: "সামনে অটোরিকশা থামে", toilet: "নিচতলায়, হুইলচেয়ার ঢোকে" },
  { code: "D", name: "শিক্ষা সহায়তা ঘ (কাল্পনিক)", kind: "ngo", label: "সাভার কেন্দ্র", visit: "শনি থেকে বৃহস্পতি, সকাল ১০টা থেকে বিকেল ৪টা। কাগজপত্র বা ফোন ছাড়াই আসা যায়।", entrance: "একটি নিচু ধাপ আছে, কর্মীরা সাহায্য করেন", route: null, toilet: null },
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
      `insert into branches(org_id, code, label, area, contact_hint, visit_note, mandate_state, mandate_until, entrance, route, toilet, access_checked_on)
       values ($1,$2,$3,'savar','প্রতিষ্ঠানের সহায়তা ডেস্ক',$4,'active',$5,$6,$7,$8,$9)
       on conflict (code) do update set visit_note = excluded.visit_note, entrance = excluded.entrance, route = excluded.route,
         toilet = excluded.toilet, access_checked_on = excluded.access_checked_on, mandate_state = 'active', mandate_until = excluded.mandate_until`,
      [org.id, o.code, o.label, o.visit, addDays(today, 60), o.entrance, o.route, o.toilet, addDays(today, -12)]);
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
      `insert into profiles(username, password_hash, alias, role, branch_id, affiliated_branch_id, centre_code)
       values ($1,$2,$3,$4,(select id from branches where code = $5),(select id from branches where code = $6),$7)
       on conflict (username) do update set alias = excluded.alias, active = true, affiliated_branch_id = excluded.affiliated_branch_id, centre_code = excluded.centre_code`,
      [a.username, hash, a.alias, a.role, a.branch, a.affiliated ?? null, a.centre ?? null]);
  }
}

/** Opened days ago, and the day the help started, if it did. Ten are old enough to count: four started within 30 days. */
const PAST: { kind: string; opened: number; started?: number; needs?: string[]; age: number }[] = [
  { kind: "education", opened: 75, started: 63, needs: ["picture"], age: 8 }, { kind: "education", opened: 70, started: 52, age: 9 },
  { kind: "education", opened: 66, started: 20, needs: ["step_free"], age: 11 }, { kind: "education", opened: 58, needs: ["sign"], age: 7 },
  { kind: "education", opened: 51, needs: ["braille"], age: 10 }, { kind: "education", opened: 44, needs: ["simple"], age: 12 },
  { kind: "reentry", opened: 62, started: 58, needs: ["flexible"], age: 13 }, { kind: "reentry", opened: 48, started: 37, needs: ["flexible"], age: 14 },
  { kind: "reentry", opened: 39, needs: ["flexible"], age: 12 }, { kind: "therapy", opened: 41, needs: ["picture"], age: 6 },
  { kind: "education", opened: 16, needs: ["sign"], age: 9 }, { kind: "reentry", opened: 9, needs: ["flexible"], age: 11 },
];

/** Added in version 7, all recent, so the 30-day rate stays the same. They give the area chart a second full group and a hidden one. */
const RECENT: typeof PAST = [
  { kind: "therapy", opened: 19, started: 11, needs: ["step_free"], age: 9 }, { kind: "therapy", opened: 14, needs: ["step_free"], age: 13 },
  { kind: "therapy", opened: 12, started: 5, needs: ["picture"], age: 7 }, { kind: "therapy", opened: 6, needs: ["sign"], age: 10 },
  { kind: "materials", opened: 17, needs: ["braille"], age: 12 }, { kind: "materials", opened: 8, needs: ["braille"], age: 9 },
];

const RESOURCES = [
  { code: "01", title: "স্কুলে প্রথম দিন", format: "easy", rights: "own", until: 180, body: "কাল আমি স্কুলে যাব।\nআমার সঙ্গে বাড়ির একজন যাবেন।\nগেটে একজন শিক্ষক আমাকে নিতে আসবেন।\nআমি আমার ক্লাস দেখব। আমার বসার জায়গা দেখব।\nকিছু না বুঝলে আমি হাত তুলব।\nকষ্ট হলে আমি বিরতি চাইতে পারি।\nছুটির সময় বাড়ির মানুষ আমাকে নিয়ে যাবেন।" },
  { code: "02", title: "দেখিয়ে কথা বলার ছবির কার্ড", format: "picture", rights: "own", until: 180, body: "water|পানি খাব\nfood|খিদে পেয়েছে\ntoilet|শৌচাগারে যাব\nhelp|সাহায্য চাই\npain|ব্যথা লাগছে\nstop|থামুন\nyes|হ্যাঁ\nno|না" },
  { code: "03", title: "ব্রেইলে ১ থেকে ১০", format: "braille", rights: "own", until: 180, body: "১|⠼⠁\n২|⠼⠃\n৩|⠼⠉\n৪|⠼⠙\n৫|⠼⠑\n৬|⠼⠋\n৭|⠼⠛\n৮|⠼⠓\n৯|⠼⠊\n১০|⠼⠁⠚" },
  { code: "04", title: "শ্রুতিলেখকের সঙ্গে পরীক্ষা দেওয়ার প্রস্তুতি", format: "audio", rights: "own", until: 180, body: "পরীক্ষার আগে শ্রুতিলেখকের সঙ্গে অন্তত একবার অনুশীলন করুন। বানান, দাঁড়ি আর নতুন লাইন কীভাবে বলবেন তা ঠিক করে নিন। প্রতিটি উত্তরের পর লেখাটি পড়ে শোনাতে বলুন। ভুল থাকলে সঙ্গে সঙ্গে জানান। উত্তর আপনার, শ্রুতিলেখক শুধু লেখেন।" },
  { code: "05", title: "গল্পের বইয়ের অডিও", format: "audio", rights: "unclear", until: 180, body: "ব্যবহারের অনুমতি নিশ্চিত নয়।" },
  { code: "06", title: "পুরোনো ভর্তি নির্দেশিকা", format: "easy", rights: "permitted", until: -20, body: "পর্যালোচনার মেয়াদ শেষ।" },
];

/** Returns the case that the demo social worker already helps with. */
async function writePast(q: Queryable, owner: string, list: typeof PAST, now: Date): Promise<string> {
  const ago = (d: number) => new Date(now.getTime() - d * DAY);
  let helped = "";
  for (const c of list) {
    const [row] = await q.query<{ id: string }>(
      `insert into cases(family_id, kind, age, area, needs, period, state, opened_at, started_at) values ($1,$2,$3,'savar',$4,'month',$5,$6,$7) returning id`,
      [owner, c.kind, c.age, c.needs ?? [], c.started === undefined ? "needs_option" : "started", ago(c.opened), c.started === undefined ? null : ago(c.started)]);
    if (c.opened === 9) helped = row!.id;
  }
  return helped;
}

/** Fictional history, so the dashboards for helpers and oversight have something to show. */
async function writeSamples(q: Queryable, now: Date) {
  const today = dhakaDay(now);
  const ago = (d: number) => new Date(now.getTime() - d * DAY);
  await q.query("delete from cases where family_id in (select id from profiles where username = 'history')");
  // This account only owns past sample cases. Nobody can sign in with it.
  const [past] = await q.query<{ id: string }>(
    `insert into profiles(username, password_hash, alias, role, active) values ('history','none','আগের নমুনা','family',false)
     on conflict (username) do update set active = false returning id`);
  const helped = await writePast(q, past!.id, [...PAST, ...RECENT], now);
  await q.query("insert into assignments(id, case_id, worker_id, granted_at, until_at) select gen_random_uuid(), $1, id, $2, $3 from profiles where username = 'worker'", [helped, ago(3), ago(-11)]);

  await q.query("delete from resources");
  for (const r of RESOURCES) {
    await q.query("insert into resources(code, title, format, body, source, usage_rights, reviewed_on, expires_on) values ($1,$2,$3,$4,$5,$6,$7,$8)",
      [r.code, r.title, r.format, r.body, r.rights === "own" ? "এই প্রকল্পের জন্য লেখা" : "নমুনা উৎস", r.rights, addDays(today, -5), addDays(today, r.until)]);
  }

  const [f] = await q.query<{ id: string }>("select id from profiles where username = 'family2'");
  await q.query("delete from corrections"); await q.query("delete from incidents"); await q.query("delete from goals");
  const report = (code: string, field: string, detail: string) => q.query(
    "insert into corrections(id, service_id, reporter_id, field, detail, at) select gen_random_uuid(), id, $2, $3, $4, $5 from services where code = $1", [code, f!.id, field, detail, ago(1)]);
  await report("B1", "fee", "গেটে বলেছে এখন মাসে ৫০০ টাকা, এখানে লেখা ৪৫০।");
  await report("A1", "schedule", "শীতকালে ক্লাস সকাল ৯টায় শুরু হয়।");
  await q.query(
    `insert into incidents(id, reporter_id, kind, detail, urgent, assigned_to, at, updated_at)
     select gen_random_uuid(), $1, 'pressure', 'ভর্তির জন্য রসিদ ছাড়া বাড়তি টাকা চাওয়া হয়েছে।', false, id, $2, $2 from profiles where username = 'safety1'`, [f!.id, ago(1)]);

  const goal = async (title: string, kind: string, days: number) => (await q.query<{ id: string }>(
    "insert into goals(id, family_id, title, kind, at) values (gen_random_uuid(),$1,$2,$3,$4) returning id", [f!.id, title, kind, ago(days)]))[0]!.id;
  const task = (g: string, title: string, owner: string, due: number, done = false) => q.query(
    "insert into goal_tasks(id, goal_id, title, owner, due_on, done_at) values (gen_random_uuid(),$1,$2,$3,$4,$5)", [g, title, owner, addDays(today, due), done ? ago(1) : null]);
  const cost = (g: string, label: string, kind: string, amount: number | null, period: string, confirmed: boolean) => q.query(
    "insert into goal_costs(id, goal_id, label, kind, amount_bdt, period, confirmed) values (gen_random_uuid(),$1,$2,$3,$4,$5,$6)", [g, label, kind, amount, period, confirmed]);
  const school = await goal("এসএসসি পরীক্ষা দেওয়া", "education", 6);
  await task(school, "শ্রুতিলেখকের জন্য স্কুলে কথা বলা", "family", 4);
  await task(school, "পরীক্ষাকেন্দ্রের নিচতলার কক্ষ নিশ্চিত করা", "institution", 12);
  await task(school, "আগের ক্লাসের নম্বরপত্র তোলা", "family", -1, true);
  await cost(school, "স্কুলের বেতন", "cost", 300, "month", true);
  await cost(school, "যাতায়াত", "cost", 600, "month", true);
  await cost(school, "স্কুলের উপবৃত্তি", "support", 250, "month", true);
  await cost(school, "স্থানীয় দলের যাতায়াত সহায়তা", "support", 400, "month", false);
  const therapy = await goal("হুইলচেয়ারে একা চলতে শেখা", "therapy", 3);
  await task(therapy, "পুনর্বাসন কেন্দ্রে সাক্ষাতের সময় নেওয়া", "worker", 6);
  await task(therapy, "হুইলচেয়ারের মাপ নেওয়া", "institution", 20);
  await cost(therapy, "অনুশীলনের ফি", "cost", 150, "once", true);
  await cost(therapy, "হুইলচেয়ার মেরামত", "cost", null, "once", true);
}

/** Private lists for the demo families only. A family that signed in with Google keeps its own. */
async function writeFamilySpace(q: Queryable, now: Date) {
  const demo = "select id from profiles where role = 'family' and google_key is null";
  for (const table of ["family_prefs", "saved_services"]) await q.query(`delete from ${table} where profile_id in (${demo})`);
  await q.query(`insert into family_prefs(profile_id, age_band, area, goal, period, updated_at) select id, '15-17', 'savar', 'fee_help', 'month', $1 from profiles where username = 'family2'`, [now]);
  // Seat news is on for the waiting list at C only. Nothing is sent until a seat really opens.
  await q.query(`insert into saved_services(profile_id, service_id, alert, saved_at) select p.id, s.id, s.code = 'C2', $1 from profiles p, services s where p.username = 'family2' and s.code in ('C2','B2')`, [now]);
}

/** Made-up points near Savar for the map. */
const BRANCH_POINTS: Record<string, [number, number]> = { A: [23.8478, 90.2571], B: [23.8667, 90.2752], C: [23.8402, 90.2719], D: [23.8571, 90.2455] };
const CENTRE_POINTS: Record<string, [number, number]> = { N: [23.8801, 90.2688], S: [23.8349, 90.2602], M: [23.8069, 90.3687] };
async function writePlaces(q: Queryable, now: Date) {
  for (const [code, [lat, lng]] of Object.entries(BRANCH_POINTS)) {
    await q.query("update branches set lat = $2, lng = $3, location_source = 'ডেমোর জন্য বানানো', location_demo = true, location_public = true, location_checked_on = $4 where code = $1", [code, lat, lng, dhakaDay(now)]);
  }
  for (const [code, [lat, lng]] of Object.entries(CENTRE_POINTS)) await q.query("update centres set lat = $2, lng = $3, location_demo = true where code = $1", [code, lat, lng]);
}

const LOCK = "select pg_advisory_xact_lock(20261231)";
/** Raise this when the sample data changes, so older local databases pick it up. */
const SAMPLE_VERSION = 8;

async function writeAll(q: Queryable, now: Date) {
  await writeCatalogue(q, now);
  await writeAccounts(q);
  await writeSamples(q, now);
  await writeExams(q, now);
  await writeFamilySpace(q, now);
  await writePlaces(q, now);
  await q.query("insert into demo_state(version) values ($1) on conflict (id) do update set version = excluded.version", [SAMPLE_VERSION]);
}

/** Puts all demo records back to the start. Accounts and sign-ins stay. */
export async function resetDemo(db: Db, now: Date) {
  await db.tx(async (q) => {
    await q.query(LOCK);
    await q.query("delete from cases");
    await q.query("delete from admin_log");
    await writeAll(q, now);
  });
}

/** Fills an empty database, and brings older sample data up to date without clearing requests. */
export async function seedIfEmpty(db: Db, now: Date): Promise<boolean> {
  return db.tx(async (q) => {
    await q.query(LOCK);
    const [state] = await q.query<{ version: number }>("select version from demo_state");
    if (state && state.version >= SAMPLE_VERSION) return false;
    // Versions 7 and 8 only add samples and places, so nothing a family wrote since version 6 is touched.
    if (state && state.version >= 6) {
      await writePlaces(q, now);
      if (state.version === 6) {
        await writeFamilySpace(q, now);
        const [past] = await q.query<{ id: string }>("select id from profiles where username = 'history'");
        if (past) await writePast(q, past.id, RECENT, now);
      }
      await q.query("update demo_state set version = $1", [SAMPLE_VERSION]);
    } else await writeAll(q, now);
    return true;
  });
}
