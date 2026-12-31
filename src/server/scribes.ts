import { DAY, addDays, dhakaDay, showDay } from "@/domain/format";
import { type QuestionFormat, type Slot } from "@/domain/exam";
import type { Language, ScribeLevel } from "@/domain/options";
import {
  EXERCISES, PAIR_ROLES, allocate, clash, dutyTime, matchScribe,
  type BookingState, type Busy, type Exercise, type Match, type PairNeed, type PairRole, type ScribeCard, type Skill,
} from "@/domain/pairing";
import { endAgreements } from "./agreements";
import type { Db, Queryable } from "./db";
import { Refusal, changed, notFound } from "./errors";
import type { Actor } from "./sessions";
import { tell } from "./updates";

const only = (actor: Actor, role: Actor["role"]) => { if (actor.role !== role) throw notFound(); };
export const officeReference = (entryId: string) => entryId.slice(0, 6).toUpperCase();

// ---- Scribe records ----

const CARD = `s.id, s.code, s.level, s.languages, s.subjects, s.skills, s.travel_minutes as travel, s.area, s.active,
  case when s.evidence_state = 'verified' and s.evidence_until < current_day then 'missing' else s.evidence_state end as evidence`;
const cards = (q: Queryable, now: Date, where = "true", params: unknown[] = []) =>
  q.query<ScribeCard>(`with today as (select $1::date as current_day) select ${CARD} from scribes s, today where s.profile_id is not null and ${where} order by s.code`, [dhakaDay(now), ...params]);

export type Profile = ScribeCard & { evidenceNote: string; evidenceUntil: string | null };
async function myScribe(q: Queryable, actor: Actor, now: Date, lock = false): Promise<Profile> {
  only(actor, "scribe");
  if (lock) await q.query("select id from scribes where profile_id = $1 for update", [actor.id]);
  const [s] = await q.query<Profile>(`with today as (select $1::date as current_day) select ${CARD}, s.evidence_note as "evidenceNote", s.evidence_until as "evidenceUntil" from scribes s, today where s.profile_id = $2`, [dhakaDay(now), actor.id]);
  if (!s) throw notFound();
  return s;
}
export const getProfile = (db: Db, actor: Actor, now: Date) => myScribe(db, actor, now);

export async function saveProfile(db: Db, actor: Actor, p: { level: ScribeLevel; languages: Language[]; subjects: string; skills: Skill[]; travel: number; active: boolean; evidenceNote: string }, now: Date) {
  await db.tx(async (q) => {
    const old = await myScribe(q, actor, now, true);
    // A new class or a new document has to be checked again.
    const again = old.level !== p.level || old.evidenceNote !== p.evidenceNote;
    await q.query("update scribes set level = $2, languages = $3, subjects = $4, skills = $5, travel_minutes = $6, active = $7, evidence_note = $8 where id = $1", [old.id, p.level, p.languages, p.subjects, p.skills, p.travel, p.active, p.evidenceNote]);
    if (again) await q.query("update scribes set evidence_state = $2, evidence_until = null where id = $1", [old.id, p.evidenceNote ? "waiting" : "missing"]);
  });
}

export type EvidenceItem = { id: string; code: string; level: ScribeLevel; note: string };
/** Only the verifier reads the evidence note. The exam office sees the result. */
export async function evidenceQueue(db: Db, actor: Actor): Promise<EvidenceItem[]> {
  only(actor, "verifier");
  return db.query("select id, code, level, evidence_note as note from scribes where evidence_state = 'waiting' and profile_id is not null order by code");
}
export async function decideEvidence(db: Db, actor: Actor, id: string, ok: boolean, now: Date) {
  only(actor, "verifier");
  const [s] = await db.query<{ profile_id: string }>("update scribes set evidence_state = $2, evidence_until = $3 where id = $1 and evidence_state = 'waiting' returning profile_id", [id, ok ? "verified" : "refused", ok ? addDays(dhakaDay(now), 180) : null]);
  if (!s) throw changed();
  await tell(db, s.profile_id, ok ? "আপনার শ্রেণির প্রমাণ যাচাই হয়েছে।" : "আপনার শ্রেণির প্রমাণ মেলেনি। প্রোফাইল থেকে নতুন প্রমাণের কথা লিখুন।", "/scribe/profile", now);
}

// ---- Bookings ----

export type Booking = Slot & {
  id: string; role: PairRole; state: BookingState; version: number; heldRevision: number; revision: number; scribeId: string; scribe: string; scribeProfile: string;
  entryPaperId: string; entryId: string; candidateId: string; officerId: string; exam: string; paperId: string; subject: string; centreId: string; language: Language; format: QuestionFormat;
  scribeNote: string; officeNote: string; rule: string | null; decidedAt: Date | null; answeredAt: Date | null;
  handoverAt: Date | null; scribeYesAt: Date | null; candidateYesAt: Date | null;
};
const EXTRA = `coalesce((select minutes from adjustments a where a.entry_id = t.id and a.kind = 'extra_time' and a.state = 'approved'), 0)`;
const PAPER = `p.id as "paperId", p.subject, p.revision, e.title as exam, e.officer_id as "officerId", t.candidate_id as "candidateId", c.id as "centreId", c.name as centre, 'কক্ষ ' || v.room as place, v.meeting_point as meeting,
  v.report_at as "reportAt", v.start_at as "startAt", v.end_at as "endAt", ${EXTRA} as extra, t.writing_language as language, t.question_format as format`;
const FROM_PAPER = `join entries t on t.id = ep.entry_id join exams e on e.id = t.exam_id join papers p on p.id = ep.paper_id
  join paper_versions v on v.paper_id = p.id and v.revision = p.revision join centres c on c.id = v.centre_id`;
const BOOKING = `select b.id, b.id::text as key, p.subject as title, b.role, b.state, b.version, b.paper_revision as "heldRevision", b.scribe_id as "scribeId", s.code as scribe, s.profile_id as "scribeProfile",
    ep.id as "entryPaperId", t.id as "entryId", b.scribe_note as "scribeNote", b.office_note as "officeNote", b.rule, b.decided_at as "decidedAt", b.answered_at as "answeredAt",
    b.handover_at as "handoverAt", b.scribe_yes_at as "scribeYesAt", b.candidate_yes_at as "candidateYesAt", ${PAPER}
  from bookings b join scribes s on s.id = b.scribe_id join entry_papers ep on ep.id = b.entry_paper_id ${FROM_PAPER}`;
const ACTIVE: readonly BookingState[] = ["invited", "accepted", "approved"];
export const isActive = (b: { state: BookingState }) => ACTIVE.includes(b.state);
export const isCurrent = (b: Pick<Booking, "state" | "heldRevision" | "revision">) => b.state === "approved" && b.heldRevision === b.revision;

export const bookings = (q: Queryable, where: string, params: unknown[]) => q.query<Booking>(`${BOOKING} where ${where} order by v.report_at, b.role, b.invited_at desc`, params);

const log = (q: Queryable, b: { id: string; revision: number }, event: string, by: Actor, at: Date, note = "") =>
  q.query("insert into booking_log(booking_id, event, paper_revision, note, by_id, at) values ($1,$2,$3,$4,$5,$6)", [b.id, event, b.revision, note, by.id, at]);

/** Everything that fills a scribe's time. The reasons are left out on purpose. */
async function busyTimes(q: Queryable, scribeIds: string[], except?: string): Promise<Map<string, Busy[]>> {
  const out = new Map<string, Busy[]>(scribeIds.map((id) => [id, []]));
  const blocks = await q.query<{ id: string; from: Date; to: Date }>(`select scribe_id as id, start_at as "from", end_at as "to" from scribe_blocks where scribe_id = any($1::uuid[])`, [scribeIds]);
  // Whole days given to a school or marked busy by the school desk.
  const days = await q.query<{ id: string; day: string }>(
    `select id, unnest(busy_on)::text as day from scribes where id = any($1::uuid[])
     union select scribe_id, exam_on::text from referrals where scribe_id = any($1::uuid[]) and status in ('sent','offered','received')`, [scribeIds]);
  const duties = await bookings(q, "b.scribe_id = any($1::uuid[]) and b.state in ('accepted','approved') and b.id is distinct from $2::uuid", [scribeIds, except ?? null]);
  for (const b of blocks) out.get(b.id)!.push({ from: b.from, to: b.to });
  for (const d of days) out.get(d.id)!.push({ from: new Date(`${d.day}T00:00:00+06:00`), to: new Date(Date.parse(`${d.day}T00:00:00+06:00`) + DAY) });
  for (const d of duties) out.get(d.scribeId)!.push(dutyTime(d));
  return out;
}

export type NeedRow = PairNeed & Slot & { entryPaperId: string; entryId: string; paperId: string; revision: number; exam: string; officerId: string; candidateId: string; centreId: string };
const needs = (q: Queryable, where: string, params: unknown[]) => q.query<NeedRow>(
  `select ep.id as "entryPaperId", ep.id::text as key, p.subject as title, t.id as "entryId", c.area as "centreArea", e.level, e.scribe_rule as rule,
     array(select kind from adjustments a where a.entry_id = t.id and a.state <> 'declined') as supports, ${PAPER}
   from entry_papers ep ${FROM_PAPER} where ${where} order by v.report_at, t.at`, params);

async function matchOne(q: Queryable, need: NeedRow, scribeId: string, now: Date, except?: string): Promise<Match> {
  const [card] = await cards(q, now, "s.id = $2", [scribeId]);
  if (!card) throw notFound();
  return matchScribe(card, need, (await busyTimes(q, [scribeId], except)).get(scribeId)!);
}

// ---- The scribe's own pages (E13 to E15, E36) ----

export type Block = { id: string; startAt: Date; endAt: Date; reason: string };
export async function scribeDay(db: Db, actor: Actor, now: Date): Promise<{ blocks: Block[]; bookings: Booking[]; travel: number }> {
  const s = await myScribe(db, actor, now);
  return {
    blocks: await db.query<Block>(`select id, start_at as "startAt", end_at as "endAt", reason from scribe_blocks where scribe_id = $1 and end_at > $2 order by start_at`, [s.id, now]),
    bookings: await bookings(db, "b.scribe_id = $1", [s.id]), travel: s.travel,
  };
}
export async function addBlock(db: Db, actor: Actor, b: Block, now: Date): Promise<number> {
  const s = await myScribe(db, actor, now);
  if (b.startAt >= b.endAt) throw new Refusal(422, "শেষের সময় শুরুর পরে দিন।", { endAt: "শেষের সময় শুরুর পরে দিন" });
  await db.query("insert into scribe_blocks(id, scribe_id, start_at, end_at, reason) values ($1,$2,$3,$4,$5) on conflict (id) do nothing", [b.id, s.id, b.startAt, b.endAt, b.reason]);
  const duties = await bookings(db, "b.scribe_id = $1 and b.state in ('accepted','approved')", [s.id]);
  return duties.filter((d) => clash(dutyTime(d), { from: b.startAt, to: b.endAt }, 0)).length;
}
export async function dropBlock(db: Db, actor: Actor, id: string, now: Date) {
  const s = await myScribe(db, actor, now);
  if (!(await db.query("delete from scribe_blocks where id = $1 and scribe_id = $2 returning id", [id, s.id])).length) throw notFound();
}

export async function myMeetings(db: Db, actor: Actor, now: Date): Promise<Meeting[]> {
  const s = await myScribe(db, actor, now);
  return meetings(db, (await bookings(db, "b.scribe_id = $1 and b.state = 'approved'", [s.id])).map((b) => b.id));
}

async function mine(q: Queryable, actor: Actor, id: string, now: Date): Promise<Booking> {
  const s = await myScribe(q, actor, now, true);
  await q.query("select id from bookings where id = $1 for update", [id]);
  const [b] = await bookings(q, "b.id = $1 and b.scribe_id = $2", [id, s.id]);
  if (!b) throw notFound();
  return b;
}

export async function answerInvite(db: Db, actor: Actor, id: string, a: { version: number; yes: boolean; note: string }, now: Date) {
  await db.tx(async (q) => {
    const b = await mine(q, actor, id, now);
    if (b.state !== "invited" || b.version !== a.version) throw changed();
    if (b.reportAt <= now) throw new Refusal(409, "এই পরীক্ষার সময় পেরিয়ে গেছে।");
    if (a.yes) {
      const [need] = await needs(q, "ep.id = $1", [b.entryPaperId]);
      const time = (await matchOne(q, need!, b.scribeId, now, b.id)).blocks;
      if (time.length) throw new Refusal(409, `এখন রাজি হওয়া যাচ্ছে না: ${time.join(", ")}। “আমার সময়” পেজটি দেখুন।`);
    }
    await q.query("update bookings set state = $2, paper_revision = $3, scribe_note = $4, answered_at = $5, version = version + 1 where id = $1", [id, a.yes ? "accepted" : "declined", b.revision, a.note, now]);
    await log(q, b, a.yes ? "accepted" : "declined", actor, now, a.note);
    await tell(q, b.officerId, `${b.scribe} ${b.title} পরীক্ষায় ${a.yes ? "রাজি হয়েছেন। আপনার সিদ্ধান্ত বাকি।" : "পারবেন না বলেছেন।"}`, "/office/review?tab=scribes", now);
  });
}

export const GAP_WAIT = DAY;
async function openGap(q: Queryable, need: { entryPaperId: string; officerId: string }, note: string, now: Date) {
  await q.query("insert into scribe_gaps(entry_paper_id, officer_id, note, next_update_at, opened_at) values ($1,$2,$3,$4,$5) on conflict (entry_paper_id) where closed_at is null do nothing", [need.entryPaperId, need.officerId, note, new Date(now.getTime() + GAP_WAIT), now]);
}
const closeGap = (q: Queryable, entryPaperId: string, now: Date) => q.query("update scribe_gaps set closed_at = $2 where entry_paper_id = $1 and closed_at is null", [entryPaperId, now]);

/** Leaves one duty. Every other duty stays, and the exam is not touched. */
export async function withdraw(db: Db, actor: Actor, id: string, a: { version: number; note: string }, now: Date) {
  await db.tx(async (q) => {
    const b = await mine(q, actor, id, now);
    if (b.state !== "accepted" && b.state !== "approved") throw changed();
    if (b.version !== a.version) throw changed();
    if (b.endAt <= now) throw new Refusal(409, "এই দায়িত্বের সময় পেরিয়ে গেছে।");
    await q.query("update bookings set state = 'withdrawn', scribe_note = $2, handover_at = null, scribe_yes_at = null, candidate_yes_at = null, version = version + 1 where id = $1", [id, a.note]);
    await endAgreements(q, id, "person", now);
    await log(q, b, "withdrawn", actor, now, a.note);
    if (b.role === "primary") await openGap(q, b, "প্রধান শ্রুতিলেখক সরে গেছেন। অফিস নতুন কাউকে ঠিক করছে।", now);
    await tell(q, b.officerId, `${b.scribe} ${b.title} পরীক্ষার ${PAIR_ROLES[b.role]} দায়িত্ব ছেড়েছেন।`, "/office/review?tab=scribes", now);
    await tell(q, b.candidateId, `${b.title} পরীক্ষার ${PAIR_ROLES[b.role]} শ্রুতিলেখক বদলাতে হবে। আপনার পরীক্ষা ঠিক আছে, অফিস কাজ করছে।`, `/entries/${b.entryId}/support`, now);
  });
}

// ---- The candidate's side (E11, E20, E37) ----

export type Nomination = { primaryId: string | null; standbyId: string | null; officeHelp: boolean };
export type Gap = { entryPaperId: string; subject: string; officer: string; note: string; nextUpdateAt: Date; openedAt: Date };
export type Meeting = { bookingId: string; at: Date; place: string; supervisor: string; exercise: Exercise; doneAt: Date | null };
const gaps = (q: Queryable, where: string, params: unknown[]) => q.query<Gap>(
  `select g.entry_paper_id as "entryPaperId", p.subject, o.alias as officer, g.note, g.next_update_at as "nextUpdateAt", g.opened_at as "openedAt" from scribe_gaps g join profiles o on o.id = g.officer_id
   join entry_papers ep on ep.id = g.entry_paper_id ${FROM_PAPER} where g.closed_at is null and ${where} order by g.next_update_at`, params);
const meetings = (q: Queryable, ids: string[]) => q.query<Meeting>(`select booking_id as "bookingId", at, place, supervisor, exercise, done_at as "doneAt" from meetings where booking_id = any($1::uuid[])`, [ids]);

async function ownEntry(q: Queryable, actor: Actor, entryId: string) {
  only(actor, "candidate");
  const [e] = await q.query<{ id: string; officer: string }>("select t.id, e.officer_id as officer from entries t join exams e on e.id = t.exam_id where t.id = $1 and t.candidate_id = $2 for update of t", [entryId, actor.id]);
  if (!e) throw notFound();
  return e;
}

export type Choice = ScribeCard & { papers: { subject: string; match: Match }[] };
/** Scribes the candidate may name, with what fits on each paper. No calendar is shown. */
async function choicesFor(q: Queryable, rows: NeedRow[], now: Date): Promise<Choice[]> {
  const all = await cards(q, now, "s.active");
  const busy = await busyTimes(q, all.map((s) => s.id));
  return all.map((s) => ({ ...s, papers: rows.map((n) => ({ subject: n.title, match: matchScribe(s, n, busy.get(s.id)!) })) })).filter((s) => !rows.length || s.papers.some((p) => !p.match.blocks.length));
}

export async function pairing(db: Db, actor: Actor, entryId: string, now: Date) {
  await ownEntry(db, actor, entryId);
  const rows = await needs(db, "t.id = $1 and v.end_at > $2", [entryId, now]);
  const [nomination] = await db.query<Nomination>(`select primary_id as "primaryId", standby_id as "standbyId", office_help as "officeHelp" from nominations where entry_id = $1`, [entryId]);
  const all = await bookings(db, "t.id = $1", [entryId]);
  const asked = await db.query<{ id: string }>("select r.booking_id as id from pairing_changes r join bookings b on b.id = r.booking_id join entry_papers ep on ep.id = b.entry_paper_id where ep.entry_id = $1", [entryId]);
  return {
    papers: rows, nomination: nomination ?? null, bookings: all, gaps: await gaps(db, "t.id = $1", [entryId]), meetings: await meetings(db, all.map((b) => b.id)),
    changeAsked: asked.map((a) => a.id), choices: await choicesFor(db, rows, now),
  };
}

export async function nominate(db: Db, actor: Actor, entryId: string, n: Nomination, now: Date) {
  if (n.primaryId && n.primaryId === n.standbyId) throw new Refusal(422, "প্রধান ও বিকল্প আলাদা মানুষ হতে হবে।", { standbyId: "আরেকজনকে বেছে নিন" });
  if (!n.primaryId && !n.officeHelp) throw new Refusal(422, "একজনকে বেছে নিন অথবা অফিসের সাহায্য চান।", { primaryId: "প্রধান শ্রুতিলেখক বেছে নিন" });
  await db.tx(async (q) => {
    const e = await ownEntry(q, actor, entryId);
    const ids = [n.primaryId, n.standbyId].filter((x): x is string => Boolean(x));
    if ((await cards(q, now, "s.active and s.id = any($2::uuid[])", [ids])).length !== ids.length) throw notFound();
    await q.query("insert into nominations(entry_id, primary_id, standby_id, office_help, at) values ($1,$2,$3,$4,$5) on conflict (entry_id) do update set primary_id = excluded.primary_id, standby_id = excluded.standby_id, office_help = excluded.office_help, at = excluded.at", [entryId, n.primaryId, n.standbyId, n.officeHelp, now]);
    await tell(q, e.officer, `আবেদন ${officeReference(entryId)} শ্রুতিলেখকের পছন্দ জানিয়েছে।`, "/office/review?tab=scribes", now);
  });
}

async function candidateBooking(q: Queryable, actor: Actor, id: string): Promise<Booking> {
  only(actor, "candidate");
  await q.query("select id from bookings where id = $1 for update", [id]);
  const [b] = await bookings(q, "b.id = $1 and t.candidate_id = $2", [id, actor.id]);
  if (!b) throw notFound();
  return b;
}
export async function meetingDone(db: Db, actor: Actor, bookingId: string, now: Date) {
  const b = await candidateBooking(db, actor, bookingId);
  if (!(await db.query("update meetings set done_at = $2 where booking_id = $1 and at <= $2 returning booking_id", [b.id, now])).length) throw new Refusal(409, "অনুশীলনের সময় এখনো আসেনি।");
}
/** Goes to the office only. The scribe is never told that the candidate asked. */
export async function askChange(db: Db, actor: Actor, bookingId: string, input: { id: string; reason: string }, now: Date) {
  await db.tx(async (q) => {
    const b = await candidateBooking(q, actor, bookingId);
    if (!isActive(b)) throw changed();
    const made = await q.query("insert into pairing_changes(id, booking_id, reason, at) values ($1,$2,$3,$4) on conflict do nothing returning id", [input.id, bookingId, input.reason, now]);
    if (made.length) await tell(q, b.officerId, `আবেদন ${officeReference(b.entryId)} গোপনে শ্রুতিলেখক বদলাতে চেয়েছে।`, "/office/review?tab=scribes", now);
  });
}

// ---- The exam office (E16 to E19, E37, E39) ----

export type Suggestion = { scribe: ScribeCard; match: Match; wish: PairRole | null };
export type Case = NeedRow & { reference: string; nomination: Nomination; bookings: Booking[]; meetings: Meeting[]; gap: Gap | null; changes: { bookingId: string; reason: string }[]; suggestions: Suggestion[]; plan: { primary?: string; standby?: string } };

export async function scribeDesk(db: Db, actor: Actor, now: Date): Promise<Case[]> {
  only(actor, "officer");
  const rows = await needs(db, "e.officer_id = $1 and v.end_at > $2 and exists (select 1 from nominations n where n.entry_id = t.id)", [actor.id, now]);
  const [noms, all, open, changes, people] = await Promise.all([
    db.query<Nomination & { entryId: string }>(`select n.entry_id as "entryId", n.primary_id as "primaryId", n.standby_id as "standbyId", n.office_help as "officeHelp" from nominations n join entries t on t.id = n.entry_id join exams e on e.id = t.exam_id where e.officer_id = $1`, [actor.id]),
    bookings(db, "e.officer_id = $1", [actor.id]), gaps(db, "e.officer_id = $1", [actor.id]),
    db.query<{ bookingId: string; reason: string; entryPaperId: string }>(`select r.booking_id as "bookingId", r.reason, b.entry_paper_id as "entryPaperId" from pairing_changes r join bookings b on b.id = r.booking_id where r.handled_at is null`),
    cards(db, now, "s.active"),
  ]);
  const met = await meetings(db, all.map((b) => b.id));
  const busy = await busyTimes(db, people.map((s) => s.id));
  const cases = rows.map((n): Case => {
    const nomination = noms.find((x) => x.entryId === n.entryId)!;
    const own = all.filter((b) => b.entryPaperId === n.entryPaperId);
    const suggestions = people.map((scribe) => ({ scribe, match: matchScribe(scribe, n, busy.get(scribe.id)!), wish: scribe.id === nomination.primaryId ? "primary" as const : scribe.id === nomination.standbyId ? "standby" as const : null }))
      .filter((s) => !own.some((b) => b.scribeId === s.scribe.id && isActive(b)))
      .sort((a, b) => a.match.blocks.length - b.match.blocks.length || Number(b.wish === "primary") - Number(a.wish === "primary") || Number(b.wish === "standby") - Number(a.wish === "standby") || a.match.review.length - b.match.review.length || b.match.reasons.length - a.match.reasons.length);
    return { ...n, reference: officeReference(n.entryId), nomination, bookings: own, meetings: met.filter((m) => own.some((b) => b.id === m.bookingId)), gap: open.find((g) => g.entryPaperId === n.entryPaperId) ?? null, changes: changes.filter((c) => c.entryPaperId === n.entryPaperId), suggestions, plan: {} };
  });
  // People who share one paper share one shift, so they are planned together.
  for (const paperId of new Set(cases.map((c) => c.paperId))) {
    const group = cases.filter((c) => c.paperId === paperId && !c.bookings.some(isActive));
    const plan = allocate(group.map((c) => ({ id: c.entryPaperId, options: c.suggestions.filter((s) => !s.match.blocks.length).map((s) => s.scribe.id) })));
    for (const c of group) c.plan = plan.get(c.entryPaperId)!;
  }
  return cases;
}

async function deskPaper(q: Queryable, actor: Actor, entryPaperId: string): Promise<NeedRow> {
  only(actor, "officer");
  const [n] = await needs(q, "ep.id = $1 and e.officer_id = $2", [entryPaperId, actor.id]);
  if (!n) throw notFound();
  return n;
}
async function deskBooking(q: Queryable, actor: Actor, id: string): Promise<{ b: Booking; need: NeedRow }> {
  only(actor, "officer");
  // The scribe first, then the booking: the same order as the scribe's own changes.
  await q.query("select s.id from scribes s join bookings b on b.scribe_id = s.id where b.id = $1 for update of s", [id]);
  await q.query("select id from bookings where id = $1 for update", [id]);
  const [b] = await bookings(q, "b.id = $1 and e.officer_id = $2", [id, actor.id]);
  if (!b) throw notFound();
  return { b, need: await deskPaper(q, actor, b.entryPaperId) };
}

export async function invite(db: Db, actor: Actor, i: { id: string; entryPaperId: string; scribeId: string; role: PairRole }, now: Date) {
  await db.tx((q) => inviteOne(q, actor, i, now));
}
async function inviteOne(q: Queryable, actor: Actor, i: { id: string; entryPaperId: string; scribeId: string; role: PairRole }, now: Date) {
  const need = await deskPaper(q, actor, i.entryPaperId);
  if (!(await q.query("select 1 from nominations where entry_id = $1", [need.entryId])).length) throw new Refusal(409, "পরীক্ষার্থী এখনো শ্রুতিলেখক চাননি।");
  if ((await q.query("select 1 from bookings where id = $1", [i.id])).length) return;
  const own = (await bookings(q, "ep.id = $1", [i.entryPaperId])).filter(isActive);
  if (own.some((b) => b.role === i.role)) throw new Refusal(409, `${PAIR_ROLES[i.role]} শ্রুতিলেখক আগেই ঠিক আছে বা আমন্ত্রণ গেছে।`);
  if (own.some((b) => b.scribeId === i.scribeId)) throw new Refusal(409, "প্রধান ও বিকল্প আলাদা মানুষ হতে হবে।");
  const m = await matchOne(q, need, i.scribeId, now);
  if (m.blocks.length) throw new Refusal(409, `আমন্ত্রণ পাঠানো যাচ্ছে না: ${m.blocks.join(", ")}।`);
  await q.query("insert into bookings(id, entry_paper_id, scribe_id, role, paper_revision, invited_at) values ($1,$2,$3,$4,$5,$6)", [i.id, i.entryPaperId, i.scribeId, i.role, need.revision, now]);
  await log(q, { id: i.id, revision: need.revision }, "invited", actor, now);
  const [s] = await q.query<{ profile_id: string }>("select profile_id from scribes where id = $1", [i.scribeId]);
  await tell(q, s!.profile_id, `${need.title} পরীক্ষায় ${PAIR_ROLES[i.role]} শ্রুতিলেখক হওয়ার আমন্ত্রণ এসেছে, ${showDay(need.reportAt)}।`, "/scribe/invites", now);
}

/** Sends the whole fair plan for one paper. It is worked out again here, so an old page cannot send an old plan. */
export async function invitePlan(db: Db, actor: Actor, paperId: string, newId: () => string, now: Date): Promise<number> {
  const group = (await scribeDesk(db, actor, now)).filter((c) => c.paperId === paperId && (c.plan.primary || c.plan.standby));
  if (!group.length) throw changed();
  let n = 0;
  await db.tx(async (q) => {
    for (const c of group) for (const role of ["primary", "standby"] as const) if (c.plan[role]) { await inviteOne(q, actor, { id: newId(), entryPaperId: c.entryPaperId, scribeId: c.plan[role]!, role }, now); n++; }
  });
  return n;
}

export type Ruling = { version: number; revision: number; state: "approved" | "returned" | "refused"; note: string; checked: boolean };
/** Saying yes is not approval. The office decides for one person, one paper and one version of that paper. */
export async function decideBooking(db: Db, actor: Actor, id: string, r: Ruling, now: Date) {
  await db.tx(async (q) => {
    const { b, need } = await deskBooking(q, actor, id);
    if (b.state !== "accepted" || b.version !== r.version || b.revision !== r.revision || b.heldRevision !== b.revision) throw changed();
    if (r.state === "approved") {
      const m = await matchOne(q, need, b.scribeId, now, b.id);
      if (m.blocks.length) throw new Refusal(409, `অনুমোদন দেওয়া যাচ্ছে না: ${m.blocks.join(", ")}।`);
      if (m.review.length && (!r.checked || !r.note)) throw new Refusal(422, `আগে নিজে যাচাই করুন: ${m.review.join(", ")}। কী দেখলেন তা কারণে লিখুন।`, { note: "কী যাচাই করলেন লিখুন" });
    } else if (!r.note) throw new Refusal(422, "কারণ লিখুন।", { note: "কারণ লিখুন" });
    const next = r.state === "returned" ? "invited" : r.state;
    await q.query("update bookings set state = $2, office_note = $3, decided_by = $4, decided_at = $5, rule = $6, version = version + 1 where id = $1", [id, next, r.note, actor.id, now, need.rule ?? "নিয়ম প্রকাশ হয়নি, অফিস যাচাই করেছে"]);
    await log(q, b, r.state, actor, now, r.note);
    if (r.state === "approved" && b.role === "primary") await closeGap(q, b.entryPaperId, now);
    const said = { approved: "অফিস অনুমোদন দিয়েছে", returned: "অফিস আবার উত্তর চেয়েছে", refused: "অফিস অনুমোদন দেয়নি" }[r.state];
    await tell(q, b.scribeProfile, `${b.title} পরীক্ষার দায়িত্ব: ${said}।`, "/scribe/invites", now);
    await tell(q, b.candidateId, `${b.title} পরীক্ষার ${PAIR_ROLES[b.role]} শ্রুতিলেখক: ${said}।`, `/entries/${b.entryId}/support`, now);
  });
}

/** Ends a pairing without saying why to the scribe. Used when the candidate asked for someone else. */
export async function endBooking(db: Db, actor: Actor, id: string, now: Date) {
  await db.tx(async (q) => {
    const { b } = await deskBooking(q, actor, id);
    if (!isActive(b)) throw changed();
    await q.query("update bookings set state = 'ended', handover_at = null, version = version + 1 where id = $1", [id]);
    await q.query("update pairing_changes set handled_at = $2 where booking_id = $1", [id, now]);
    await endAgreements(q, id, "person", now);
    await log(q, b, "ended", actor, now);
    if (b.role === "primary" && b.state === "approved") await openGap(q, b, "নতুন প্রধান শ্রুতিলেখক খোঁজা হচ্ছে।", now);
    await tell(q, b.scribeProfile, `${b.title} পরীক্ষার দায়িত্বটি আর নেই। অফিস জুটি নতুন করে সাজিয়েছে।`, "/scribe/invites", now);
    await tell(q, b.candidateId, `${b.title} পরীক্ষার ${PAIR_ROLES[b.role]} শ্রুতিলেখক বদলানো হচ্ছে।`, `/entries/${b.entryId}/support`, now);
  });
}

export async function planMeeting(db: Db, actor: Actor, bookingId: string, m: { at: Date; place: string; supervisor: string; exercise: Exercise }, now: Date) {
  await db.tx(async (q) => {
    const { b } = await deskBooking(q, actor, bookingId);
    if (b.state !== "approved") throw new Refusal(409, "আগে শ্রুতিলেখকের অনুমোদন দিন।");
    if (m.at <= now || m.at >= b.reportAt) throw new Refusal(422, "আজ থেকে পরীক্ষার আগের একটি সময় দিন।", { at: "পরীক্ষার আগের সময় দিন" });
    await q.query("insert into meetings(booking_id, at, place, supervisor, exercise) values ($1,$2,$3,$4,$5) on conflict (booking_id) do update set at = excluded.at, place = excluded.place, supervisor = excluded.supervisor, exercise = excluded.exercise, done_at = null", [bookingId, m.at, m.place, m.supervisor, m.exercise]);
    const text = `${b.title} পরীক্ষার আগে অনুশীলন, ${showDay(m.at)}: ${EXERCISES[m.exercise]}।`;
    await tell(q, b.candidateId, text, `/entries/${b.entryId}/support`, now);
    await tell(q, b.scribeProfile, text, "/scribe/invites", now);
  });
}

/** Asks an approved standby and the candidate. Nothing changes until both agree. */
export async function askHandover(db: Db, actor: Actor, id: string, now: Date) {
  await db.tx(async (q) => {
    const { b, need } = await deskBooking(q, actor, id);
    if (b.role !== "standby" || !isCurrent(b)) throw new Refusal(409, "এই বিকল্পের বর্তমান অনুমোদন নেই। তাই দায়িত্ব দেওয়া যাবে না।");
    if ((await bookings(q, "ep.id = $1 and b.role = 'primary'", [b.entryPaperId])).some(isActive)) throw new Refusal(409, "প্রধান শ্রুতিলেখক এখনো আছেন।");
    const m = await matchOne(q, need, b.scribeId, now, b.id);
    if (m.blocks.length) throw new Refusal(409, `দায়িত্ব দেওয়া যাচ্ছে না: ${m.blocks.join(", ")}।`);
    await q.query("update bookings set handover_at = $2, scribe_yes_at = null, candidate_yes_at = null, version = version + 1 where id = $1", [id, now]);
    await log(q, b, "handover_asked", actor, now);
    await tell(q, b.scribeProfile, `${b.title} পরীক্ষায় আপনাকে প্রধান হতে বলা হচ্ছে। রাজি কি না জানান।`, "/scribe/invites", now);
    await tell(q, b.candidateId, `${b.title} পরীক্ষায় আপনার বিকল্প শ্রুতিলেখক লিখবেন কি না জানান।`, `/entries/${b.entryId}/support`, now);
  });
}
export async function answerHandover(db: Db, actor: Actor, id: string, yes: boolean, now: Date): Promise<boolean> {
  return db.tx(async (q) => {
    if (actor.role === "candidate") await q.query("select s.id from scribes s join bookings b on b.scribe_id = s.id where b.id = $1 for update of s", [id]);
    const b = actor.role === "candidate" ? await candidateBooking(q, actor, id) : await mine(q, actor, id, now);
    if (!b.handoverAt) throw changed();
    await log(q, b, yes ? "handover_yes" : "handover_no", actor, now);
    if (!yes) {
      await q.query("update bookings set handover_at = null, scribe_yes_at = null, candidate_yes_at = null, version = version + 1 where id = $1", [id]);
      await tell(q, b.officerId, `${b.title} পরীক্ষায় বিকল্পকে প্রধান করা যাচ্ছে না। একজন রাজি নন।`, "/office/review?tab=scribes", now);
      return false;
    }
    const col = actor.role === "candidate" ? "candidate_yes_at" : "scribe_yes_at";
    await q.query(`update bookings set ${col} = coalesce(${col}, $2) where id = $1`, [id, now]);
    if (!(actor.role === "candidate" ? b.scribeYesAt : b.candidateYesAt)) return false;
    const [need] = await needs(q, "ep.id = $1", [b.entryPaperId]);
    if (!isCurrent(b) || (await matchOne(q, need!, b.scribeId, now, b.id)).blocks.length) throw new Refusal(409, "এর মধ্যে অনুমোদন বা সময় বদলে গেছে। অফিস আবার দেখবে।");
    await q.query("update bookings set role = 'primary', handover_at = null, version = version + 1 where id = $1", [id]);
    await log(q, b, "handover_done", actor, now);
    await closeGap(q, b.entryPaperId, now);
    await tell(q, b.officerId, `${b.scribe} এখন ${b.title} পরীক্ষার প্রধান শ্রুতিলেখক।`, "/office/review?tab=scribes", now);
    return true;
  });
}

/** Names who is working on a paper without a scribe and when the candidate hears next. The exam goes on. */
export async function noteGap(db: Db, actor: Actor, entryPaperId: string, g: { note: string; nextUpdateAt: Date }, now: Date) {
  await db.tx(async (q) => {
    const need = await deskPaper(q, actor, entryPaperId);
    if ((await bookings(q, "ep.id = $1 and b.role = 'primary'", [entryPaperId])).some(isCurrent)) throw new Refusal(409, "এই পরীক্ষায় অনুমোদিত শ্রুতিলেখক আছেন।");
    if (g.nextUpdateAt <= now) throw new Refusal(422, "পরের খবরের জন্য সামনের একটি সময় দিন।", { nextUpdateAt: "সামনের সময় দিন" });
    await openGap(q, need, g.note, now);
    await q.query("update scribe_gaps set note = $2, next_update_at = $3 where entry_paper_id = $1 and closed_at is null", [entryPaperId, g.note, g.nextUpdateAt]);
    await tell(q, need.candidateId, `${need.title} পরীক্ষার শ্রুতিলেখক নিয়ে নতুন খবর: ${g.note}`, `/entries/${need.entryId}/support`, now);
  });
}

/** A new time, room or length ends every answer given for the old one. Other papers keep theirs. */
export async function reopenBookings(q: Queryable, where: "paper" | "entry", id: string, by: Actor, now: Date) {
  const rows = await bookings(q, `${where === "paper" ? "p.id" : "t.id"} = $1 and b.state in ('accepted','approved')`, [id]);
  for (const b of rows) {
    await q.query("update bookings set state = 'invited', office_note = 'পরীক্ষার সময় বা জায়গা বদলেছে। আবার উত্তর দিন।', handover_at = null, scribe_yes_at = null, candidate_yes_at = null, version = version + 1 where id = $1", [b.id]);
    await endAgreements(q, b.id, "changed", now);
    await log(q, b, "reopened", by, now);
    await tell(q, b.scribeProfile, `${b.title} পরীক্ষার সময় বা জায়গা বদলেছে। আবার উত্তর দিন।`, "/scribe/invites", now);
  }
}

export type LogRow = { bookingId: string; event: string; note: string; by: string; revision: number; at: Date };
export async function bookingHistory(db: Db, actor: Actor): Promise<LogRow[]> {
  only(actor, "officer");
  return db.query(`select l.booking_id as "bookingId", l.event, l.note, w.alias as by, l.paper_revision as revision, l.at from booking_log l join profiles w on w.id = l.by_id join bookings b on b.id = l.booking_id
    join entry_papers ep on ep.id = b.entry_paper_id join entries t on t.id = ep.entry_id join exams e on e.id = t.exam_id where e.officer_id = $1 order by l.id`, [actor.id]);
}
