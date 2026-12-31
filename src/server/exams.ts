import { dhakaDay } from "@/domain/format";
import {
  ADJUSTMENTS, DECISIONS, DOCUMENTS, STEPS, cardDifferences, changedFields, stepDue, type Adjustment, type Card, type Costs, type Criteria, type Decision, type DocumentKey, type EntryState, type Leg,
  type PaperVersion, type QuestionFormat, type Slot, type Step, type Todo,
} from "@/domain/exam";
import type { Language } from "@/domain/options";
import { keysOf } from "@/domain/options";
import type { Db, Queryable } from "./db";
import { Refusal, changed, notFound } from "./errors";
import { reopenBookings } from "./scribes";
import type { Actor } from "./sessions";
import { tell } from "./updates";

const only = (actor: Actor, role: Actor["role"]) => { if (actor.role !== role) throw notFound(); };

// ---- Public notices ----

export type Exam = Criteria & { id: string; code: string; title: string; authority: string; area: string; applyBy: string; fee: number | null; summary: string; source: string; revision: number; publishedAt: Date; firstPaper: Date | null };
const EXAM = `select e.id, e.code, e.title, e.authority, e.area, e.min_age as "minAge", e.max_age as "maxAge", e.level, e.attendance,
    n.apply_by as "applyBy", n.fee_bdt as fee, n.summary, n.source, n.revision, n.published_at as "publishedAt",
    (select min(v.report_at) from papers p join paper_versions v on v.paper_id = p.id and v.revision = p.revision where p.exam_id = e.id) as "firstPaper"
  from exams e join lateral (select * from exam_notices x where x.exam_id = e.id order by x.revision desc limit 1) n on true`;

export const listExams = (q: Queryable) => q.query<Exam>(`${EXAM} order by n.apply_by, e.code`);
export async function getExam(q: Queryable, id: string): Promise<Exam | null> {
  return (await q.query<Exam>(`${EXAM} where e.id = $1`, [id]))[0] ?? null;
}
export type Notice = { revision: number; applyBy: string; fee: number | null; summary: string; source: string; publishedAt: Date };
export const listNotices = (q: Queryable, examId: string) =>
  q.query<Notice>(`select revision, apply_by as "applyBy", fee_bdt as fee, summary, source, published_at as "publishedAt" from exam_notices where exam_id = $1 order by revision desc`, [examId]);

const VERSION = `v.revision, c.name as centre, v.room, v.meeting_point as meeting, v.report_at as "reportAt", v.start_at as "startAt", v.end_at as "endAt", v.source, v.published_at as "publishedAt"`;
export type Paper = PaperVersion & { id: string; code: string; subject: string; centreId: string };
export const listPapers = (q: Queryable, examId: string) =>
  q.query<Paper>(`select p.id, p.code, p.subject, c.id as "centreId", ${VERSION} from papers p join paper_versions v on v.paper_id = p.id and v.revision = p.revision
    join centres c on c.id = v.centre_id where p.exam_id = $1 order by v.report_at`, [examId]);
export const paperHistory = (q: Queryable, paperId: string) =>
  q.query<PaperVersion>(`select ${VERSION} from paper_versions v join centres c on c.id = v.centre_id where v.paper_id = $1 order by v.revision desc`, [paperId]);

export type Centre = { id: string; name: string; gate: string | null; path: string | null; toilet: string | null; ramp: string | null; checkedOn: string | null };
export const listCentres = (q: Queryable) => q.query<Centre>(`select id, name, gate, path, toilet, ramp, checked_on as "checkedOn" from centres order by code`);

export type TravelOption = { id: string; kind: "lodging" | "transport"; name: string; centre: string; detail: string; cost: number | null; reviewedOn: string };
export const travelOptions = (q: Queryable, now: Date) => q.query<TravelOption>(
  `select t.id, t.kind, t.name, c.name as centre, t.detail, t.cost_bdt as cost, t.reviewed_on as "reviewedOn" from travel_options t join centres c on c.id = t.centre_id
   where t.reviewed_on is not null and t.valid_until >= $1::date order by t.kind desc, t.code`, [dhakaDay(now)]);

// ---- Eligibility questions (E03) ----

export type Question = { id: string; examId: string; exam: string; missing: string[]; detail: string; answer: string | null; verdict: "yes" | "no" | null; at: Date };
const QUESTION = `select q.id, q.exam_id as "examId", e.title as exam, q.missing, q.detail, q.answer, q.verdict, q.at from exam_questions q join exams e on e.id = q.exam_id`;

export async function askOffice(db: Db, actor: Actor, input: { id: string; examId: string; missing: string[]; detail: string }, now: Date) {
  only(actor, "candidate");
  if (!(await getExam(db, input.examId))) throw notFound();
  await db.query("insert into exam_questions(id, exam_id, candidate_id, missing, detail, at) values ($1,$2,$3,$4,$5,$6) on conflict do nothing", [input.id, input.examId, actor.id, input.missing, input.detail, now]);
}
export const myQuestions = (db: Db, actor: Actor, examId: string) => db.query<Question>(`${QUESTION} where q.candidate_id = $1 and q.exam_id = $2 order by q.at desc`, [actor.id, examId]);

// ---- Entries (E04 to E09, E33) ----

export type Entry = {
  id: string; examId: string; exam: string; state: EntryState; language: Language; format: QuestionFormat; steps: Step[]; documents: Partial<Record<DocumentKey, "have" | "missing">>;
  feeReportedAt: Date | null; officeNote: string; version: number; applyBy: string; fee: number | null; at: Date;
};
const ENTRY = `select t.id, t.exam_id as "examId", e.title as exam, t.state, t.writing_language as language, t.question_format as format, t.steps_done as steps, t.documents,
    t.fee_reported_at as "feeReportedAt", t.office_note as "officeNote", t.version, t.at, n.apply_by as "applyBy", n.fee_bdt as fee
  from entries t join exams e on e.id = t.exam_id join lateral (select * from exam_notices x where x.exam_id = e.id order by x.revision desc limit 1) n on true`;

export async function listEntries(db: Db, actor: Actor): Promise<Entry[]> {
  only(actor, "candidate");
  return db.query<Entry>(`${ENTRY} where t.candidate_id = $1 order by n.apply_by desc`, [actor.id]);
}
export async function getEntry(db: Db, actor: Actor, id: string): Promise<Entry> {
  const [e] = actor.role === "candidate" ? await db.query<Entry>(`${ENTRY} where t.id = $1 and t.candidate_id = $2`, [id, actor.id]) : [];
  if (!e) throw notFound();
  return e;
}

export type AdjustmentRow = { kind: Adjustment; state: Decision; minutes: number | null; answer: string };
export const listAdjustments = (q: Queryable, entryId: string) => q.query<AdjustmentRow>("select kind, state, minutes, answer from adjustments where entry_id = $1 order by kind", [entryId]);

export async function startEntry(db: Db, actor: Actor, examId: string, id: string, now: Date): Promise<string> {
  only(actor, "candidate");
  return db.tx(async (q) => {
    const exam = await getExam(q, examId);
    if (!exam) throw notFound();
    const [old] = await q.query<{ id: string }>("select id from entries where candidate_id = $1 and exam_id = $2", [actor.id, examId]);
    if (old) return old.id;
    if (exam.applyBy < dhakaDay(now)) throw new Refusal(409, "আবেদনের শেষ তারিখ পেরিয়ে গেছে। অফিসে কথা বলুন।");
    await q.query("insert into entries(id, candidate_id, exam_id, at) values ($1,$2,$3,$4)", [id, actor.id, examId, now]);
    await q.query("insert into entry_papers(entry_id, paper_id, seen_revision) select $1, id, revision from papers where exam_id = $2", [id, examId]);
    return id;
  });
}

async function own(q: Queryable, actor: Actor, id: string): Promise<{ state: EntryState; version: number; applyBy: string }> {
  only(actor, "candidate");
  const [e] = await q.query<{ state: EntryState; version: number; applyBy: string }>(
    `select t.state, t.version, (select apply_by from exam_notices n where n.exam_id = t.exam_id order by revision desc limit 1) as "applyBy" from entries t where t.id = $1 and t.candidate_id = $2 for update of t`, [id, actor.id]);
  if (!e) throw notFound();
  return e;
}
const editable = (e: { state: EntryState }) => { if (e.state === "submitted" || e.state === "accepted") throw new Refusal(409, "আবেদন জমা দেওয়া হয়ে গেছে। বদলাতে হলে অফিসে কথা বলুন।"); };

export async function saveChoices(db: Db, actor: Actor, id: string, input: { language: Language; format: QuestionFormat }) {
  await db.tx(async (q) => {
    editable(await own(q, actor, id));
    const [old] = await q.query<{ language: Language }>("select writing_language as language from entries where id = $1", [id]);
    await q.query("update entries set writing_language = $2, question_format = $3, version = version + 1 where id = $1", [id, input.language, input.format]);
    if (old!.language !== input.language) await reopenBookings(q, "entry", id, actor, new Date());
  });
}

/** Brings over what the candidate chose before. Every support is asked for again, never approved by copying. */
export async function reuseEntry(db: Db, actor: Actor, id: string, fromId: string) {
  await db.tx(async (q) => {
    editable(await own(q, actor, id));
    await own(q, actor, fromId);
    await q.query("update entries t set writing_language = o.writing_language, question_format = o.question_format, version = t.version + 1 from entries o where t.id = $1 and o.id = $2", [id, fromId]);
    await q.query("insert into adjustments(entry_id, kind) select $1, kind from adjustments where entry_id = $2 on conflict (entry_id, kind) do nothing", [id, fromId]);
  });
}

export async function setNoticeRead(db: Db, actor: Actor, id: string, done: boolean) {
  await db.tx(async (q) => {
    await own(q, actor, id);
    await q.query("update entries set steps_done = case when $2 then array_append(array_remove(steps_done, 'notice'), 'notice') else array_remove(steps_done, 'notice') end where id = $1", [id, done]);
  });
}

export async function setDocuments(db: Db, actor: Actor, id: string, docs: Partial<Record<DocumentKey, "have" | "missing">>) {
  await db.tx(async (q) => {
    editable(await own(q, actor, id));
    await q.query("update entries set documents = $2::jsonb where id = $1", [id, JSON.stringify(docs)]);
  });
}

/** The candidate's own word about paying. It never moves the application forward. */
export async function reportFee(db: Db, actor: Actor, id: string, paid: boolean, now: Date) {
  await db.tx(async (q) => {
    await own(q, actor, id);
    await q.query("update entries set fee_reported_at = $2 where id = $1", [id, paid ? now : null]);
  });
}

export async function submitEntry(db: Db, actor: Actor, id: string, now: Date) {
  await db.tx(async (q) => {
    const e = await own(q, actor, id);
    if (e.state === "submitted") return;
    editable(e);
    if (e.applyBy < dhakaDay(now) && e.state === "draft") throw new Refusal(409, "আবেদনের শেষ তারিখ পেরিয়ে গেছে। অফিসে কথা বলুন।");
    const [row] = await q.query<{ documents: Entry["documents"] }>("select documents from entries where id = $1", [id]);
    const missing = keysOf(DOCUMENTS).filter((d) => row!.documents[d] !== "have");
    if (missing.length) throw new Refusal(422, `আগে এই কাগজগুলো ঠিক করুন: ${missing.map((d) => DOCUMENTS[d].label).join(", ")}।`);
    if (!(await q.query("select 1 from entry_papers where entry_id = $1", [id])).length) throw new Refusal(422, "সময়সূচিতে অন্তত একটি বিষয় রাখুন।");
    await q.query("update entries set state = 'submitted', version = version + 1 where id = $1", [id]);
  });
}

export async function askAdjustment(db: Db, actor: Actor, id: string, kind: Adjustment) {
  await db.tx(async (q) => {
    await own(q, actor, id);
    await q.query("insert into adjustments(entry_id, kind) values ($1,$2) on conflict (entry_id, kind) do update set state = 'asked', minutes = null, answer = '', decided_by = null, decided_at = null where adjustments.state = 'declined'", [id, kind]);
  });
}
export async function dropAdjustment(db: Db, actor: Actor, id: string, kind: Adjustment) {
  await db.tx(async (q) => { await own(q, actor, id); await q.query("delete from adjustments where entry_id = $1 and kind = $2", [id, kind]); });
}

// ---- Timetable (E10, E41, E46) ----

type CheckedCard = Card & { revision: number | null; differences: ReturnType<typeof cardDifferences> };
export type MyPaper = Slot & { id: string; own: boolean; paperId?: string; entryId?: string; exam?: string; code?: string; revision?: number; seen?: number; centreId?: string; card: CheckedCard | null };

/** Approved extra minutes come from the office decision each time, so they survive any change to the timetable. */
export async function timetable(db: Db, actor: Actor): Promise<MyPaper[]> {
  only(actor, "candidate");
  const listed = await db.query<PaperVersion & { id: string; paperId: string; entryId: string; exam: string; code: string; subject: string; centreId: string; seen: number; extra: number; cc: string | null; cr: string | null; ct: Date | null; cardRevision: number | null }>(
    `select ep.id, p.id as "paperId", t.id as "entryId", e.title as exam, p.code, p.subject, c.id as "centreId", ep.seen_revision as seen, ep.card_centre as cc, ep.card_room as cr, ep.card_report_at as ct,
       ep.card_revision as "cardRevision", coalesce((select minutes from adjustments a where a.entry_id = t.id and a.kind = 'extra_time' and a.state = 'approved'), 0) as extra, ${VERSION}
     from entry_papers ep join entries t on t.id = ep.entry_id join exams e on e.id = t.exam_id join papers p on p.id = ep.paper_id
     join paper_versions v on v.paper_id = p.id and v.revision = p.revision join centres c on c.id = v.centre_id where t.candidate_id = $1`, [actor.id]);
  const mine = await db.query<{ id: string; subject: string; place: string; reportAt: Date; startAt: Date; endAt: Date; extra: number }>(
    `select id, subject, place, report_at as "reportAt", start_at as "startAt", end_at as "endAt", extra_minutes as extra from own_papers where candidate_id = $1`, [actor.id]);
  return [
    ...listed.map((p): MyPaper => {
      const card = p.cc && p.cr && p.ct ? { centre: p.cc, room: p.cr, reportAt: p.ct } : null;
      return {
        key: `p:${p.paperId}`, id: p.id, own: false, paperId: p.paperId, entryId: p.entryId, exam: p.exam, code: p.code, title: p.subject, centre: p.centre, centreId: p.centreId, place: `কক্ষ ${p.room}`, meeting: p.meeting,
        reportAt: p.reportAt, startAt: p.startAt, endAt: p.endAt, extra: p.extra, revision: p.revision, seen: p.seen,
        card: card && { ...card, revision: p.cardRevision, differences: cardDifferences(p, card) },
      };
    }),
    ...mine.map((p): MyPaper => ({ key: `o:${p.id}`, id: p.id, own: true, title: p.subject, centre: p.place, place: "", meeting: "", reportAt: p.reportAt, startAt: p.startAt, endAt: p.endAt, extra: p.extra, card: null })),
  ].sort((a, b) => a.reportAt.getTime() - b.reportAt.getTime());
}

/** Papers of the candidate's exams that are not on the timetable now. */
export async function addablePapers(db: Db, actor: Actor): Promise<{ id: string; entryId: string; subject: string; exam: string }[]> {
  only(actor, "candidate");
  return db.query(`select p.id, t.id as "entryId", p.subject, e.title as exam from entries t join papers p on p.exam_id = t.exam_id join exams e on e.id = t.exam_id
    where t.candidate_id = $1 and t.state in ('draft','returned') and not exists (select 1 from entry_papers ep where ep.entry_id = t.id and ep.paper_id = p.id) order by p.code`, [actor.id]);
}

export async function addPaper(db: Db, actor: Actor, entryId: string, paperId: string) {
  await db.tx(async (q) => {
    editable(await own(q, actor, entryId));
    const done = await q.query("insert into entry_papers(entry_id, paper_id, seen_revision) select t.id, p.id, p.revision from entries t join papers p on p.exam_id = t.exam_id where t.id = $1 and p.id = $2 on conflict (entry_id, paper_id) do update set entry_id = excluded.entry_id returning id", [entryId, paperId]);
    if (!done.length) throw notFound();
  });
}

export async function removePaper(db: Db, actor: Actor, id: string) {
  only(actor, "candidate");
  await db.tx(async (q) => {
    const [p] = await q.query<{ entry_id: string }>("select ep.entry_id from entry_papers ep join entries t on t.id = ep.entry_id where ep.id = $1 and t.candidate_id = $2", [id, actor.id]);
    if (!p) throw notFound();
    editable(await own(q, actor, p.entry_id));
    if ((await q.query("select 1 from bookings where entry_paper_id = $1 and state in ('invited','accepted','approved')", [id])).length) throw new Refusal(409, "এই পরীক্ষায় শ্রুতিলেখক ঠিক করা হচ্ছে। আগে অফিসে জানান।");
    await q.query("delete from entry_papers where id = $1", [id]);
  });
}

export type OwnPaper = { id: string; subject: string; place: string; reportAt: Date; startAt: Date; endAt: Date; extra: number };
export async function saveOwnPaper(db: Db, actor: Actor, p: OwnPaper) {
  only(actor, "candidate");
  if (p.reportAt > p.startAt || p.startAt >= p.endAt) throw new Refusal(422, "সময়গুলো পরপর হতে হবে: পৌঁছানো, শুরু, শেষ।", { endAt: "শেষের সময় শুরুর পরে দিন" });
  const done = await db.query(
    `insert into own_papers(id, candidate_id, subject, place, report_at, start_at, end_at, extra_minutes) values ($1,$2,$3,$4,$5,$6,$7,$8)
     on conflict (id) do update set subject = excluded.subject, place = excluded.place, report_at = excluded.report_at, start_at = excluded.start_at, end_at = excluded.end_at, extra_minutes = excluded.extra_minutes
     where own_papers.candidate_id = excluded.candidate_id returning id`, [p.id, actor.id, p.subject, p.place, p.reportAt, p.startAt, p.endAt, p.extra]);
  if (!done.length) throw notFound();
}
export async function dropOwnPaper(db: Db, actor: Actor, id: string) {
  only(actor, "candidate");
  if (!(await db.query("delete from own_papers where id = $1 and candidate_id = $2 returning id", [id, actor.id])).length) throw notFound();
}

export async function markSeen(db: Db, actor: Actor, id: string) {
  only(actor, "candidate");
  const done = await db.query("update entry_papers ep set seen_revision = p.revision from papers p, entries t where p.id = ep.paper_id and t.id = ep.entry_id and ep.id = $1 and t.candidate_id = $2 returning ep.id", [id, actor.id]);
  if (!done.length) throw notFound();
}

/** Keeps what the card says beside the timetable. The timetable itself is not touched. */
export async function saveCard(db: Db, actor: Actor, id: string, card: Card, revision: number) {
  only(actor, "candidate");
  await db.tx(async (q) => {
    const [paper] = await q.query<{ revision: number }>(
      `select p.revision from entry_papers ep join entries t on t.id = ep.entry_id join papers p on p.id = ep.paper_id
       where ep.id = $1 and t.candidate_id = $2 for share of p for update of ep`, [id, actor.id]);
    if (!paper) throw notFound();
    if (paper.revision !== revision) throw changed();
    await q.query("update entry_papers set card_centre = $2, card_room = $3, card_report_at = $4, card_revision = $5 where id = $1",
      [id, card.centre, card.room, card.reportAt, revision]);
  });
}

// ---- Journeys (E42 to E44) ----

export type Journey = Leg & { id: string; label: string; costs: Costs; funds: number | null; chosen: boolean };
export async function listJourneys(db: Db, actor: Actor): Promise<Journey[]> {
  only(actor, "candidate");
  return db.query<Journey>(`select id, from_key as "fromKey", to_key as "toKey", label, travel, delay, rest, costs, funds_bdt as funds, chosen from journeys where candidate_id = $1 order by at, id`, [actor.id]);
}
export async function saveJourney(db: Db, actor: Actor, j: Omit<Journey, "chosen">, now: Date) {
  const keys = new Set((await timetable(db, actor)).map((p) => p.key));
  if (!keys.has(j.fromKey) || !keys.has(j.toKey)) throw notFound();
  await db.tx(async (q) => {
    const [any] = await q.query("select 1 from journeys where candidate_id = $1 and from_key = $2 and to_key = $3 and chosen", [actor.id, j.fromKey, j.toKey]);
    await q.query("insert into journeys(id, candidate_id, from_key, to_key, label, travel, delay, rest, costs, funds_bdt, chosen, at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12) on conflict (id) do nothing",
      [j.id, actor.id, j.fromKey, j.toKey, j.label, j.travel, j.delay, j.rest, JSON.stringify(j.costs), j.funds, !any, now]);
  });
}
export async function chooseJourney(db: Db, actor: Actor, id: string) {
  only(actor, "candidate");
  await db.tx(async (q) => {
    const [j] = await q.query<{ from_key: string; to_key: string }>("select from_key, to_key from journeys where id = $1 and candidate_id = $2 for update", [id, actor.id]);
    if (!j) throw notFound();
    await q.query("update journeys set chosen = false where candidate_id = $1 and from_key = $2 and to_key = $3", [actor.id, j.from_key, j.to_key]);
    await q.query("update journeys set chosen = true where id = $1", [id]);
  });
}
export async function dropJourney(db: Db, actor: Actor, id: string) {
  only(actor, "candidate");
  if (!(await db.query("delete from journeys where id = $1 and candidate_id = $2 returning id", [id, actor.id])).length) throw notFound();
}

// ---- What to do next (E04, E05) ----

export function stepsDone(e: Entry, adjustments: AdjustmentRow[], timetable: MyPaper[]): Record<Step, boolean> {
  const papers = timetable.filter((p) => p.entryId === e.id);
  return {
    notice: e.steps.includes("notice"), documents: keysOf(DOCUMENTS).every((d) => e.documents[d] === "have"), support: adjustments.length > 0,
    fee: e.fee === 0 || Boolean(e.feeReportedAt), submit: e.state === "submitted" || e.state === "accepted",
    card: papers.length > 0 && papers.every((p) => p.card && p.card.revision === p.revision && !p.card.differences.length),
  };
}

export async function todos(db: Db, actor: Actor, now: Date): Promise<Todo[]> {
  const [entries, papers] = await Promise.all([listEntries(db, actor), timetable(db, actor)]);
  const out: Todo[] = [];
  for (const e of entries) {
    const mine = papers.filter((p) => p.entryId === e.id);
    const first = mine[0]?.reportAt ?? null;
    if (mine.length && mine.every((p) => p.endAt < now)) continue;
    const done = stepsDone(e, await listAdjustments(db, e.id), mine);
    for (const s of keysOf(STEPS)) {
      if (done[s] || (s === "card" && !done.submit)) continue;
      out.push({ step: s, title: `${STEPS[s].label}, ${e.exam}`, owner: STEPS[s].owner, due: stepDue(s, e.applyBy, first), href: s === "support" ? `/entries/${e.id}/support` : `/entries/${e.id}#${s}`, help: s === "fee" || s === "documents" ? "স্কুলের অফিস" : "পরীক্ষা অফিসের সহায়তা ডেস্ক" });
    }
  }
  for (const p of papers) if (!p.own && p.seen !== p.revision && p.endAt > now) {
    out.push({ step: "changed", title: `${p.title}: বিজ্ঞপ্তি বদলেছে, দেখে নিন`, owner: "আপনি", due: dhakaDay(now), href: "/calendar", help: "পরীক্ষা অফিসের সহায়তা ডেস্ক" });
  }
  return out.sort((a, b) => String(a.due).localeCompare(String(b.due)));
}

// ---- The exam office ----

export type OfficeEntry = { id: string; reference: string; exam: string; state: EntryState; format: QuestionFormat; language: Language; version: number; feeReported: boolean; adjustments: AdjustmentRow[] };

export async function officeQueue(db: Db, actor: Actor, now: Date): Promise<{ entries: OfficeEntry[]; questions: Question[]; papers: (Paper & { exam: string; history: PaperVersion[] })[] }> {
  only(actor, "officer");
  const rows = await db.query<Omit<OfficeEntry, "adjustments" | "reference">>(
    `select t.id, e.title as exam, t.state, t.question_format as format, t.writing_language as language, t.version, t.fee_reported_at is not null as "feeReported" from entries t join exams e on e.id = t.exam_id
     where e.officer_id = $1 and (t.state = 'submitted' or exists (select 1 from adjustments a where a.entry_id = t.id and a.state = 'asked'))
       and exists (select 1 from papers p join paper_versions v on v.paper_id = p.id and v.revision = p.revision where p.exam_id = e.id and v.end_at > $2) order by t.at`, [actor.id, now]);
  const entries = await Promise.all(rows.map(async (r) => ({ ...r, reference: r.id.slice(0, 6).toUpperCase(), adjustments: await listAdjustments(db, r.id) })));
  const questions = await db.query<Question>(`${QUESTION} where e.officer_id = $1 and q.answer is null order by q.at`, [actor.id]);
  const papers = await db.query<Paper & { exam: string }>(`select p.id, p.code, p.subject, e.title as exam, c.id as "centreId", ${VERSION} from papers p join exams e on e.id = p.exam_id
    join paper_versions v on v.paper_id = p.id and v.revision = p.revision join centres c on c.id = v.centre_id where e.officer_id = $1 and v.end_at > $2 order by v.report_at`, [actor.id, now]);
  return { entries, questions, papers: await Promise.all(papers.map(async (p) => ({ ...p, history: await paperHistory(db, p.id) }))) };
}

async function scoped(q: Queryable, actor: Actor, entryId: string) {
  only(actor, "officer");
  const [e] = await q.query<{ state: EntryState; version: number }>("select t.state, t.version from entries t join exams e on e.id = t.exam_id where t.id = $1 and e.officer_id = $2 for update of t", [entryId, actor.id]);
  if (!e) throw notFound();
  return e;
}

export async function decideAdjustment(db: Db, actor: Actor, entryId: string, d: { kind: Adjustment; state: "approved" | "declined"; minutes: number | null; answer: string }, now: Date) {
  await db.tx(async (q) => {
    await scoped(q, actor, entryId);
    const minutes = d.kind === "extra_time" && d.state === "approved" ? d.minutes : null;
    if (d.kind === "extra_time" && d.state === "approved" && !minutes) throw new Refusal(422, "কত মিনিট তা লিখুন।", { minutes: "মিনিট লিখুন" });
    const done = await q.query("update adjustments set state = $3, minutes = $4, answer = $5, decided_by = $6, decided_at = $7 where entry_id = $1 and kind = $2 and state = 'asked' returning id", [entryId, d.kind, d.state, minutes, d.answer, actor.id, now]);
    if (!done.length) throw changed();
    if (minutes) await reopenBookings(q, "entry", entryId, actor, now);
    await tellCandidate(q, entryId, `${ADJUSTMENTS[d.kind].label}: ${DECISIONS[d.state]}।`, `/entries/${entryId}/support`, now);
  });
}
async function tellCandidate(q: Queryable, entryId: string, text: string, href: string, now: Date) {
  const [e] = await q.query<{ id: string }>("select candidate_id as id from entries where id = $1", [entryId]);
  await tell(q, e!.id, text, href, now);
}

export async function decideEntry(db: Db, actor: Actor, entryId: string, d: { version: number; state: "accepted" | "returned"; note: string }, now: Date) {
  await db.tx(async (q) => {
    const e = await scoped(q, actor, entryId);
    if (e.state !== "submitted" || e.version !== d.version) throw changed();
    await q.query("update entries set state = $2, office_note = $3, version = version + 1 where id = $1", [entryId, d.state, d.note]);
    await tellCandidate(q, entryId, `আপনার আবেদন ${d.state === "accepted" ? "গ্রহণ করা হয়েছে" : "ঠিক করার জন্য ফেরত এসেছে"}।`, `/entries/${entryId}`, now);
  });
}

export async function answerQuestion(db: Db, actor: Actor, id: string, a: { verdict: "yes" | "no"; answer: string }, now: Date) {
  only(actor, "officer");
  const [found] = await db.query("select 1 from exam_questions q join exams e on e.id = q.exam_id where q.id = $1 and e.officer_id = $2", [id, actor.id]);
  if (!found) throw notFound();
  if (!(await db.query("update exam_questions set verdict = $2, answer = $3, answered_at = $4 where id = $1 and answer is null returning id", [id, a.verdict, a.answer, now])).length) throw changed();
  const [k] = await db.query<{ candidate: string; exam: string }>("select candidate_id as candidate, exam_id as exam from exam_questions where id = $1", [id]);
  await tell(db, k!.candidate, "যোগ্যতার প্রশ্নের উত্তর এসেছে।", `/exams/${k!.exam}`, now);
}

export type Revision = { centreId: string; room: string; meeting: string; reportAt: Date; startAt: Date; endAt: Date; source: string };
/** Publishes a new version of one paper. Earlier versions stay, and other papers are not touched. */
export async function revisePaper(db: Db, actor: Actor, paperId: string, version: number, r: Revision, now: Date) {
  only(actor, "officer");
  if (r.reportAt > r.startAt || r.startAt >= r.endAt) throw new Refusal(422, "সময়গুলো পরপর হতে হবে: পৌঁছানো, শুরু, শেষ।", { endAt: "শেষের সময় শুরুর পরে দিন" });
  await db.tx(async (q) => {
    const [p] = await q.query<{ revision: number }>("select p.revision from papers p join exams e on e.id = p.exam_id where p.id = $1 and e.officer_id = $2 for update of p", [paperId, actor.id]);
    if (!p) throw notFound();
    if (p.revision !== version) throw changed();
    if (!(await q.query("select 1 from centres where id = $1", [r.centreId])).length) throw notFound();
    await q.query("insert into paper_versions(paper_id, revision, centre_id, room, meeting_point, report_at, start_at, end_at, source, published_at, published_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
      [paperId, version + 1, r.centreId, r.room, r.meeting, r.reportAt, r.startAt, r.endAt, r.source, now, actor.id]);
    const [after, before] = await paperHistory(q, paperId);
    if (!changedFields(before!, after!).length) throw new Refusal(422, "কোনো তথ্য বদলায়নি, তাই নতুন সংস্করণ রাখা হয়নি।");
    await q.query("update papers set revision = $2 where id = $1", [paperId, version + 1]);
    await reopenBookings(q, "paper", paperId, actor, now);
    const people = await q.query<{ id: string; subject: string }>("select distinct t.candidate_id as id, p.subject from entry_papers ep join entries t on t.id = ep.entry_id join papers p on p.id = ep.paper_id where p.id = $1", [paperId]);
    for (const c of people) await tell(q, c.id, `${c.subject} পরীক্ষার বিজ্ঞপ্তি বদলেছে।`, "/calendar", now);
  });
}
