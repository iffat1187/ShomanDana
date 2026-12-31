import { FIELD_KEYS } from "@/domain/agreement";
import { ADJUSTMENTS } from "@/domain/exam";
import { addDays, dhakaDay } from "@/domain/format";
import type { Queryable } from "./db";

const CENTRES = [
  { code: "N", name: "উত্তর কেন্দ্র (কাল্পনিক)", area: "savar", gate: "মূল গেট, ধাপ নেই", path: "গেট থেকে নিচতলার কক্ষ পর্যন্ত পাকা পথ", toilet: "নিচতলায়, দরজা চওড়া", ramp: "পূর্ব দিকে ঢালু পথ", checked: -4 },
  { code: "S", name: "দক্ষিণ কেন্দ্র (কাল্পনিক)", area: "savar", gate: "পাশের গেট, একজন সাহায্যকারী থাকেন", path: null, toilet: null, ramp: "মূল ভবনে আছে", checked: -9 },
  { code: "M", name: "মিরপুর কেন্দ্র (কাল্পনিক)", area: "mirpur", gate: null, path: null, toilet: null, ramp: null, checked: null },
];

const RULE = "শ্রুতিলেখক নীতিমালা ২০২৫, তফসিল ১";

const EXAMS = [
  { code: "X1", title: "এসএসসি নির্বাচনী পরীক্ষা (নমুনা)", authority: "নমুনা পরীক্ষা কর্তৃপক্ষ", area: "savar", officer: "officer1", ages: [14, 20], level: "ssc", attendance: 70, rule: RULE,
    notices: [
      { by: 2, fee: 300, ago: 9, source: "নমুনা বিজ্ঞপ্তি ১২/ক", text: "প্রথম বিজ্ঞপ্তি।" },
      { by: 4, fee: 300, ago: 2, source: "নমুনা সংশোধনী ১২/খ", text: "আবেদনের সময় দুই দিন বাড়ানো হয়েছে।" }] },
  { code: "X2", title: "অষ্টম শ্রেণির বৃত্তি পরীক্ষা (নমুনা)", authority: "নমুনা বৃত্তি পর্ষদ", area: "dhamrai", officer: "officer1", ages: [12, 16], level: "8", attendance: null, rule: null,
    notices: [{ by: 12, fee: 0, ago: 5, source: "নমুনা বিজ্ঞপ্তি ৭", text: "উপস্থিতির শর্ত বিজ্ঞপ্তিতে লেখা নেই।" }] },
  { code: "X3", title: "কারিগরি ভর্তি পরীক্ষা (নমুনা)", authority: "নমুনা কারিগরি প্রতিষ্ঠান", area: "mirpur", officer: "officer2", ages: [15, 25], level: "ssc", attendance: null, rule: null,
    notices: [{ by: 9, fee: 500, ago: 6, source: "নমুনা বিজ্ঞপ্তি ৩৩", text: "ফি জমা দিতে হবে আবেদনের দিনেই।" }] },
  { code: "X4", title: "নবম শ্রেণির মূল্যায়ন (নমুনা)", authority: "নমুনা পরীক্ষা কর্তৃপক্ষ", area: "savar", officer: "officer2", ages: [13, 18], level: "9", attendance: 60, rule: RULE,
    notices: [{ by: -2, fee: null, ago: 20, source: "নমুনা বিজ্ঞপ্তি ৪", text: "ফির অঙ্ক বিজ্ঞপ্তিতে লেখা নেই।" }] },
  { code: "X6", title: "এসএসসি মডেল টেস্ট (নমুনা)", authority: "নমুনা পরীক্ষা কর্তৃপক্ষ", area: "savar", officer: "officer1", ages: [14, 20], level: "ssc", attendance: 70, rule: RULE,
    notices: [{ by: -8, fee: 0, ago: 25, source: "নমুনা বিজ্ঞপ্তি ১৮", text: "আজকের পরীক্ষা, কেন্দ্রের হাজিরা দেখার জন্য।" }] },
  { code: "X0", title: "এসএসসি প্রাক্‌-নির্বাচনী, আগের টার্ম (নমুনা)", authority: "নমুনা পরীক্ষা কর্তৃপক্ষ", area: "savar", officer: "officer1", ages: [14, 20], level: "ssc", attendance: 70, rule: RULE,
    notices: [{ by: -100, fee: 300, ago: 130, source: "নমুনা বিজ্ঞপ্তি ২", text: "শেষ হয়ে যাওয়া পরীক্ষা।" }] },
];

const PAPERS = [
  { exam: "X1", code: "P1", subject: "বাংলা", centre: "N", room: "১২", meet: "অভ্যর্থনা ডেস্ক", day: 7, at: ["09:30", "10:00", "11:00"] },
  { exam: "X1", code: "P2", subject: "ইংরেজি", centre: "S", room: "৩", meet: "পাশের গেট", day: 7, at: ["13:00", "13:30", "15:00"] },
  { exam: "X1", code: "P3", subject: "গণিত", centre: "N", room: "১২", meet: "অভ্যর্থনা ডেস্ক", day: 9, at: ["09:30", "10:00", "12:00"] },
  { exam: "X2", code: "P4", subject: "বাংলা ও গণিত", centre: "S", room: "১", meet: "মূল গেট", day: 16, at: ["09:30", "10:00", "12:00"] },
  { exam: "X3", code: "P5", subject: "ভর্তি পরীক্ষা", centre: "M", room: "২০৪", meet: "তথ্যকেন্দ্র", day: 20, at: ["14:30", "15:00", "16:00"] },
  { exam: "X4", code: "P6", subject: "সব বিষয়", centre: "N", room: "৫", meet: "অভ্যর্থনা ডেস্ক", day: 5, at: ["09:30", "10:00", "12:00"] },
  { exam: "X6", code: "P7", subject: "বিজ্ঞান", centre: "N", room: "৭", meet: "মূল গেট", day: 0, at: ["09:30", "10:00", "12:00"] },
  { exam: "X0", code: "P0", subject: "বাংলা", centre: "N", room: "৪", meet: "অভ্যর্থনা ডেস্ক", day: -90, at: ["09:30", "10:00", "12:00"] },
];

const TRAVEL = [
  { code: "L1", kind: "lodging", name: "পরীক্ষার্থী বিশ্রামাগার (কাল্পনিক)", centre: "S", detail: "নিচতলায় ঘর, একজন সঙ্গী বিনা খরচে", cost: 350, reviewed: true },
  { code: "L2", kind: "lodging", name: "গেটের পাশের মেস (কাল্পনিক)", centre: "S", detail: "পর্যালোচনা হয়নি", cost: 200, reviewed: false },
  { code: "T1", kind: "transport", name: "স্কুলের পরীক্ষার ভ্যান (কাল্পনিক)", centre: "S", detail: "হুইলচেয়ার ওঠে, স্কুলের অফিসে আগের দিন জানাতে হয়", cost: 80, reviewed: true },
  { code: "T2", kind: "transport", name: "উত্তর কেন্দ্রের সহায়তা অটো (কাল্পনিক)", centre: "N", detail: "বাসস্ট্যান্ড থেকে গেট পর্যন্ত, চালক প্রশিক্ষণ পাওয়া", cost: 40, reviewed: true },
];

const HELPERS = [
  { code: "শ্রু-০১", login: "scribe1", skills: ["dictation", "tables"], travel: 60, note: "স্কুলের প্রত্যয়নপত্র, ৮ম শ্রেণি", state: "waiting", busy: [{ day: 7, from: "11:20", to: "13:30", why: "আরেকজনের পরীক্ষায় কথা দেওয়া" }] },
  { code: "শ্রু-০২", login: "scribe2", skills: ["dictation", "read_aloud", "typing"], travel: 45, note: "স্কুলের প্রত্যয়নপত্র, ৮ম শ্রেণি", state: "verified", busy: [{ day: 7, from: "12:00", to: "18:00", why: "মায়ের সঙ্গে হাসপাতালে যেতে হবে" }] },
  { code: "শ্রু-০৫", login: "scribe3", skills: ["read_aloud"], travel: 30, note: "স্কুলের প্রত্যয়নপত্র, ৬ষ্ঠ শ্রেণি", state: "verified", busy: [] },
];

/** Fictional exams counted from the day of the last reset. */
export async function writeExams(q: Queryable, now: Date) {
  const today = dhakaDay(now);
  const at = (day: number, time: string) => new Date(`${addDays(today, day)}T${time}:00+06:00`);
  for (const table of ["updates", "next_steps", "arrival_consents", "scribe_blocks", "journeys", "own_papers", "travel_options", "exams", "centres"]) await q.query(`delete from ${table}`);
  for (const c of CENTRES) {
    await q.query("insert into centres(code, name, area, gate, path, toilet, ramp, checked_on) values ($1,$2,$3,$4,$5,$6,$7,$8)", [c.code, c.name, c.area, c.gate, c.path, c.toilet, c.ramp, c.checked === null ? null : addDays(today, c.checked)]);
  }
  for (const e of EXAMS) {
    await q.query("insert into exams(code, title, authority, area, officer_id, min_age, max_age, level, attendance, scribe_rule) select $1,$2,$3,$4,id,$6,$7,$8,$9,$10 from profiles where username = $5",
      [e.code, e.title, e.authority, e.area, e.officer, e.ages[0], e.ages[1], e.level, e.attendance, e.rule]);
    for (const [i, n] of e.notices.entries()) {
      await q.query("insert into exam_notices(exam_id, revision, apply_by, fee_bdt, summary, source, published_at) select id,$2,$3,$4,$5,$6,$7 from exams where code = $1", [e.code, i + 1, addDays(today, n.by), n.fee, n.text, n.source, at(-n.ago, "10:00")]);
    }
  }
  for (const p of PAPERS) {
    await q.query("insert into papers(exam_id, code, subject) select id,$2,$3 from exams where code = $1", [p.exam, p.code, p.subject]);
    await q.query(
      `insert into paper_versions(paper_id, revision, centre_id, room, meeting_point, report_at, start_at, end_at, source, published_at)
       select p.id, 1, c.id, $3, $4, $5, $6, $7, $8, $9 from papers p, centres c where p.code = $1 and c.code = $2`,
      [p.code, p.centre, p.room, p.meet, at(p.day, p.at[0]!), at(p.day, p.at[1]!), at(p.day, p.at[2]!), "নমুনা সময়সূচি", at(Math.min(-2, p.day - 10), "10:00")]);
  }
  for (const t of TRAVEL) {
    await q.query("insert into travel_options(code, kind, name, centre_id, detail, cost_bdt, reviewed_on, valid_until) select $1,$2,$3,id,$5,$6,$7,$8 from centres where code = $4",
      [t.code, t.kind, t.name, t.centre, t.detail, t.cost, t.reviewed ? addDays(today, -6) : null, t.reviewed ? addDays(today, 60) : null]);
  }

  await q.query("update exams set result_on = $1, recheck_until = $2 where code = 'X0'", [addDays(today, -3), addDays(today, 7)]);

  // One candidate mid-way through an application, with last term's entry to reuse.
  const entry = async (code: string, state: string, steps: string[], docs: object, format: string, ago: number, who = "candidate1", language = "bn") => (await q.query<{ id: string }>(
    `insert into entries(id, candidate_id, exam_id, state, steps_done, documents, question_format, at, writing_language)
     select gen_random_uuid(), p.id, e.id, $2, $3, $4::jsonb, $5, $6, $8 from profiles p, exams e where p.username = $7 and e.code = $1 returning id`,
    [code, state, steps, JSON.stringify(docs), format, at(-ago, "12:00"), who, language]))[0]!.id;
  const have = { registration: "have", photo: "have", disability: "have", consent: "have" };
  const old = await entry("X0", "accepted", ["notice", "card"], have, "large", 110);
  const current = await entry("X1", "draft", ["notice"], { registration: "have", photo: "have", disability: "missing" }, "large", 1);
  for (const id of [old, current]) await q.query("insert into entry_papers(entry_id, paper_id, seen_revision) select t.id, p.id, 1 from entries t join papers p on p.exam_id = t.exam_id where t.id = $1", [id]);
  const adjust = (id: string, kind: string, minutes: number | null, approved: boolean) => q.query(
    `insert into adjustments(entry_id, kind, state, minutes, answer, decided_by, decided_at) select $1,$2,$3,$4,$5,case when $6 then id end,$7 from profiles where username = 'officer1'`,
    [id, kind, approved ? "approved" : "asked", minutes, approved ? "নীতিমালা অনুযায়ী অনুমোদিত।" : "", approved, approved ? at(-1, "15:00") : null]);
  await adjust(old, "extra_time", 30, true);
  await adjust(old, "computer", null, true);
  await adjust(current, "extra_time", 30, true);
  await adjust(current, "ground_floor", null, true);
  await adjust(current, "written_instructions", null, false);

  // A second candidate writes the same first paper in English, so two people need scribes at once.
  const other = await entry("X1", "accepted", ["notice"], have, "print", 3, "candidate2", "en");
  await q.query("insert into entry_papers(entry_id, paper_id, seen_revision) select $1, id, 1 from papers where code = 'P1'", [other]);
  await adjust(other, "extra_time", 15, true);
  await q.query("insert into nominations(entry_id, office_help, at) values ($1, true, $2)", [other, at(-1, "11:00")]);

  // Their other exam already has an approved scribe, and a fresh Nirbhul check waiting for both answers.
  const ready = await entry("X2", "accepted", ["notice", "card"], have, "print", 4, "candidate2");
  await q.query("insert into nominations(entry_id, office_help, at) values ($1, true, $2)", [ready, at(-2, "11:00")]);
  const [pair] = await q.query<{ id: string }>(
    `with ep as (insert into entry_papers(entry_id, paper_id, seen_revision) select $1, id, 1 from papers where code = 'P4' returning id)
     insert into bookings(id, entry_paper_id, scribe_id, role, state, paper_revision, office_note, invited_at, answered_at, decided_by, decided_at)
     select gen_random_uuid(), ep.id, s.id, 'primary', 'approved', 1, 'বিজ্ঞপ্তিতে শ্রেণির সীমা নেই, স্কুলের কাগজ নিজে দেখেছি', $2, $3, o.id, $4
     from ep, scribes s, profiles o where s.code = 'শ্রু-০৫' and o.username = 'officer1' returning id`,
    [ready, at(-2, "11:30"), at(-2, "17:00"), at(-1, "12:00")]);
  await q.query("insert into booking_log(booking_id, event, paper_revision, by_id, at) select $1, 'approved', 1, id, $2 from profiles where username = 'officer1'", [pair!.id, at(-1, "12:00")]);
  await q.query(
    `insert into agreements(id, booking_id, paper_revision, open_fields, expires_at, opened_by, opened_at)
     select gen_random_uuid(), $1, 1, $2, $3, id, $4 from profiles where username = 'officer1'`, [pair!.id, FIELD_KEYS, at(5, "20:00"), at(-1, "12:05")]);

  // Today at the north centre: one candidate whose scribe is still on the way, and one who needs no scribe.
  const person = async (n: string) => (await q.query<{ id: string }>(
    `insert into profiles(username, password_hash, alias, role, active) values ($1,'none','আগের নমুনা','candidate',false) on conflict (username) do update set active = false returning username as id`, [n]))[0]!.id;
  const pairUp = async (id: string, paper: string, scribe: string, day: number) => (await q.query<{ id: string }>(
    `insert into bookings(id, entry_paper_id, scribe_id, role, state, paper_revision, rule, invited_at, answered_at, decided_by, decided_at)
     select gen_random_uuid(), ep.id, s.id, 'primary', 'approved', 1, $4, $5, $6, o.id, $7 from entry_papers ep join papers p on p.id = ep.paper_id, scribes s, profiles o
     where ep.entry_id = $1 and p.code = $2 and s.code = $3 and o.username = 'officer1' returning id`, [id, paper, scribe, RULE, at(day - 9, "11:00"), at(day - 9, "17:00"), at(day - 8, "12:00")]))[0]!.id;
  const joins = (id: string, paper: string) => q.query("insert into entry_papers(entry_id, paper_id, seen_revision) select $1, id, 1 from papers where code = $2", [id, paper]);
  const wants = (id: string, day: number) => q.query("insert into nominations(entry_id, office_help, at) values ($1, true, $2)", [id, at(day, "11:00")]);

  const nadia = await entry("X6", "accepted", ["notice", "card"], have, "large", 12, "candidate3");
  await joins(nadia, "P7"); await wants(nadia, -10);
  await adjust(nadia, "extra_time", 30, true);
  await adjust(nadia, "ground_floor", null, true);
  const duty = await pairUp(nadia, "P7", "শ্রু-০৫", 0);
  const said = { date: today, start: "10:00", centre: CENTRES[0]!.name, room: "৭", meeting: "মূল গেট" };
  const [check] = await q.query<{ id: string }>(
    `insert into agreements(id, booking_id, paper_revision, state, open_fields, expires_at, opened_by, opened_at, done_at)
     select gen_random_uuid(), $1, 1, 'done', '{}', $2, id, $3, $4 from profiles where username = 'officer1' returning id`, [duty, at(-1, "20:00"), at(-5, "12:00"), at(-4, "18:00")]);
  for (const who of ["candidate3", "scribe3"]) {
    await q.query("insert into agreement_answers(agreement_id, profile_id, round, answers, at) select $1, id, 1, $3::jsonb, $4 from profiles where username = $2", [check!.id, who, JSON.stringify(said), at(-4, "17:00")]);
    await q.query("insert into agreement_confirmations(agreement_id, profile_id, at) select $1, id, $3 from profiles where username = $2", [check!.id, who, at(-4, "18:00")]);
  }
  await q.query(
    `insert into centre_notes(entry_paper_id, paper_revision, content, sent_by, sent_at) select ep.id, 1, $2::jsonb, o.id, $3 from entry_papers ep, profiles o where ep.entry_id = $1 and o.username = 'officer1'`,
    [nadia, JSON.stringify([`${ADJUSTMENTS.extra_time.label}, ৩০ মিনিট`, ADJUSTMENTS.ground_floor.label, "প্রধান শ্রুতিলেখক শ্রু-০৫"]), at(-7, "12:00")]);
  await q.query("insert into updates(profile_id, body, href, at) select id, 'বিজ্ঞান পরীক্ষার তথ্যে দুজনেই একমত ও নিশ্চিত।', '/agreements/' || $1, $2 from profiles where username = 'candidate3'", [check!.id, at(-4, "18:00")]);
  const walkIn = await entry("X6", "accepted", ["notice", "card"], have, "print", 12, await person("roster"));
  await joins(walkIn, "P7");
  await adjust(walkIn, "light", null, true);

  // Last term, so shortages can be counted without showing any one person. Seven asked, four were covered, three came.
  await wants(old, -120);
  const before: [string, string, boolean][] = [[old, "শ্রু-০২", true]];
  for (const [i, scribe] of ["শ্রু-০১", "শ্রু-০৩", "শ্রু-০৫", "", "", ""].entries()) {
    const id = await entry("X0", "accepted", ["notice", "card"], have, "print", 110, await person(`past${i + 1}`));
    await joins(id, "P0"); await wants(id, -120);
    if (scribe) before.push([id, scribe, scribe !== "শ্রু-০১"]);
  }
  for (const [id, scribe, came] of before) {
    const b = await pairUp(id, "P0", scribe, -90);
    if (came) await q.query("insert into checkins(id, entry_paper_id, booking_id, by_id, at) select gen_random_uuid(), b.entry_paper_id, b.id, c.id, $2 from bookings b, profiles c where b.id = $1 and c.username = 'centre-n'", [b, at(-90, "09:20")]);
  }

  for (const s of HELPERS) {
    await q.query(
      `update scribes set profile_id = (select id from profiles where username = $2), skills = $3, travel_minutes = $4, evidence_note = $5, evidence_state = $6, evidence_until = $7, active = true where code = $1`,
      [s.code, s.login, s.skills, s.travel, s.note, s.state, s.state === "verified" ? addDays(today, 200) : null]);
    for (const b of s.busy) await q.query("insert into scribe_blocks(id, scribe_id, start_at, end_at, reason) select gen_random_uuid(), id, $2, $3, $4 from scribes where code = $1", [s.code, at(b.day, b.from), at(b.day, b.to), b.why]);
  }
}
