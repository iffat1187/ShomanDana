import { FIELDS, FIELD_KEYS, MEETING_POINTS, compare, officialValues, plainValue, type AgreementState, type Compared, type EndReason, type Field, type Values } from "@/domain/agreement";
import { DAY } from "@/domain/format";
import type { Db, Queryable } from "./db";
import { Refusal, changed, notFound } from "./errors";
import type { Actor } from "./sessions";
import { tell } from "./updates";

export const AGREEMENT_DAYS = 5;

type Record = {
  id: string; bookingId: string; revision: number; paperRevision: number; state: AgreementState; round: number; openFields: Field[]; expiresAt: Date; openedAt: Date; endedAt: Date | null; endReason: EndReason | null; doneAt: Date | null;
  candidateId: string; scribeId: string; scribe: string; officerId: string; entryId: string; title: string; exam: string; bookingState: string;
  centre: string; room: string; meeting: string; reportAt: Date; startAt: Date; endAt: Date; extra: number; language: "bn" | "en"; version: string;
};
// Details come from the version the agreement was opened for, so an old copy keeps its old words.
const RECORD = `select g.id, g.booking_id as "bookingId", g.paper_revision as revision, p.revision as "paperRevision", g.state, g.round, g.open_fields as "openFields", g.expires_at as "expiresAt", g.opened_at as "openedAt", g.ended_at as "endedAt", g.end_reason as "endReason", g.done_at as "doneAt",
    t.candidate_id as "candidateId", s.profile_id as "scribeId", s.code as scribe, e.officer_id as "officerId", t.id as "entryId", p.subject as title, e.title as exam, b.state as "bookingState",
    c.name as centre, v.room, v.meeting_point as meeting, v.report_at as "reportAt", v.start_at as "startAt", v.end_at as "endAt", v.source as version, t.writing_language as language,
    coalesce((select minutes from adjustments a where a.entry_id = t.id and a.kind = 'extra_time' and a.state = 'approved'), 0) as extra
  from agreements g join bookings b on b.id = g.booking_id join scribes s on s.id = b.scribe_id join entry_papers ep on ep.id = b.entry_paper_id join entries t on t.id = ep.entry_id
  join exams e on e.id = t.exam_id join papers p on p.id = ep.paper_id join paper_versions v on v.paper_id = p.id and v.revision = g.paper_revision join centres c on c.id = v.centre_id`;

const isPart = (g: Record, actor: Actor) => (actor.role === "candidate" && g.candidateId === actor.id) || (actor.role === "scribe" && g.scribeId === actor.id);
async function load(q: Queryable, actor: Actor, id: string, lock = false): Promise<Record> {
  if (lock) await q.query("select id from agreements where id = $1 for update", [id]);
  const [g] = await q.query<Record>(`${RECORD} where g.id = $1`, [id]);
  if (!g || !isPart(g, actor)) throw notFound();
  return g;
}

type AnswerRow = { by: string; round: number; answers: Values };
const answersOf = (q: Queryable, id: string) => q.query<AnswerRow>("select profile_id as by, round, answers from agreement_answers where agreement_id = $1 order by round", [id]);
/** The newest round that both people finished. Anything still waiting is left out. */
function closedRound(g: Record, rows: AnswerRow[]): Compared[] | null {
  for (let r = g.round; r > 0; r--) {
    const one = rows.find((a) => a.round === r && a.by === g.candidateId), two = rows.find((a) => a.round === r && a.by === g.scribeId);
    if (one && two) return compare(officialValues(g), one.answers, two.answers);
  }
  return null;
}

export type AgreementView = Omit<Record, "candidateId" | "scribeId" | "officerId"> & {
  me: "candidate" | "scribe"; live: boolean; mine: Values | null; sent: boolean; otherSent: boolean; closed: Compared[] | null; confirmed: boolean; otherConfirmed: boolean; centres: string[]; meetings: string[];
};
const liveNow = (g: Record, now: Date) => !g.endedAt && g.bookingState === "approved" && g.revision === g.paperRevision && (g.state === "done" || g.expiresAt > now);

/** A pending answer from the other person is reduced to yes or no here, before it can reach a page. */
export async function getAgreement(db: Db, actor: Actor, id: string, now: Date): Promise<AgreementView> {
  const g = await load(db, actor, id);
  const [rows, confirms, centres, points] = await Promise.all([
    answersOf(db, id), db.query<{ by: string }>("select profile_id as by from agreement_confirmations where agreement_id = $1", [id]),
    db.query<{ name: string }>("select name from centres order by code"), db.query<{ name: string }>("select distinct meeting_point as name from paper_versions where meeting_point <> ''"),
  ]);
  const own = rows.filter((r) => r.by === actor.id);
  const { candidateId, scribeId, officerId, ...rest } = g;
  void officerId;
  const other = actor.id === candidateId ? scribeId : candidateId;
  const closed = closedRound(g, rows);
  // Before a round closes, the office values would give the answer away.
  const hidden = closed ? {} : { centre: "", room: "", meeting: "", startAt: new Date(0), reportAt: new Date(0), endAt: new Date(0) };
  return {
    ...rest, ...hidden, me: actor.id === candidateId ? "candidate" : "scribe", live: liveNow(g, now), mine: own.at(-1)?.answers ?? null,
    sent: own.some((r) => r.round === g.round), otherSent: rows.some((r) => r.by === other && r.round === g.round), closed,
    confirmed: confirms.some((c) => c.by === actor.id), otherConfirmed: confirms.some((c) => c.by === other),
    centres: centres.map((c) => c.name), meetings: [...new Set([...MEETING_POINTS, ...points.map((p) => p.name)])].sort(),
  };
}

export type AgreementLine = { id: string; bookingId: string; state: AgreementState; live: boolean; title: string; round: number; expiresAt: Date; endReason: EndReason | null };
const line = (g: Record, now: Date): AgreementLine => ({ id: g.id, bookingId: g.bookingId, state: g.state, live: liveNow(g, now), title: g.title, round: g.round, expiresAt: g.expiresAt, endReason: g.endReason });
export async function myAgreements(db: Db, actor: Actor, now: Date): Promise<AgreementLine[]> {
  const rows = await db.query<Record>(`${RECORD} where t.candidate_id = $1 or s.profile_id = $1 order by g.opened_at desc`, [actor.id]);
  return rows.filter((g) => isPart(g, actor)).map((g) => line(g, now));
}
export type OfficeAgreement = AgreementLine & { closed: Compared[] | null; sent: number };
export async function officeAgreements(db: Db, actor: Actor, now: Date): Promise<OfficeAgreement[]> {
  if (actor.role !== "officer") throw notFound();
  const rows = await db.query<Record>(`${RECORD} where e.officer_id = $1 order by g.opened_at desc`, [actor.id]);
  return Promise.all(rows.map(async (g) => { const a = await answersOf(db, g.id); return { ...line(g, now), closed: closedRound(g, a), sent: a.filter((x) => x.round === g.round).length }; }));
}

export async function openAgreement(db: Db, actor: Actor, bookingId: string, id: string, now: Date) {
  if (actor.role !== "officer") throw notFound();
  await db.tx(async (q) => {
    await q.query("select id from bookings where id = $1 for update", [bookingId]);
    const [b] = await q.query<{ state: string; held: number; revision: number; report: Date; candidate: string; scribe: string; title: string }>(
      `select b.state, b.paper_revision as held, p.revision, v.report_at as report, t.candidate_id as candidate, s.profile_id as scribe, p.subject as title from bookings b join scribes s on s.id = b.scribe_id join entry_papers ep on ep.id = b.entry_paper_id
       join entries t on t.id = ep.entry_id join exams e on e.id = t.exam_id join papers p on p.id = ep.paper_id join paper_versions v on v.paper_id = p.id and v.revision = p.revision where b.id = $1 and e.officer_id = $2`, [bookingId, actor.id]);
    if (!b) throw notFound();
    if ((await q.query("select 1 from agreements where id = $1", [id])).length) return;
    if (b.state !== "approved" || b.held !== b.revision) throw new Refusal(409, "আগে এই জুটির বর্তমান অনুমোদন দিন।");
    if (b.report <= now) throw new Refusal(409, "এই পরীক্ষার সময় পেরিয়ে গেছে।");
    await q.query("update agreements set state = 'ended', ended_at = $2, end_reason = 'expired' where booking_id = $1 and ended_at is null and state <> 'done' and expires_at <= $2", [bookingId, now]);
    if ((await q.query("select 1 from agreements where booking_id = $1 and ended_at is null", [bookingId])).length) throw new Refusal(409, "এই জুটির যাচাই আগেই খোলা আছে।");
    await q.query("insert into agreements(id, booking_id, paper_revision, open_fields, expires_at, opened_by, opened_at) values ($1,$2,$3,$4,$5,$6,$7)",
      [id, bookingId, b.revision, FIELD_KEYS, new Date(Math.min(b.report.getTime(), now.getTime() + AGREEMENT_DAYS * DAY)), actor.id, now]);
    for (const who of [b.candidate, b.scribe]) await tell(q, who, `${b.title} পরীক্ষার তথ্য মিলিয়ে নেওয়ার যাচাই খোলা হয়েছে।`, `/agreements/${id}`, now);
  });
}

function mustBeLive(g: Record, now: Date) {
  if (!liveNow(g, now)) throw new Refusal(409, "এই যাচাই আর চলে না। অফিস নতুন করে খুলবে।");
}

export async function sendAnswers(db: Db, actor: Actor, id: string, input: { round: number; values: Partial<Values> }, now: Date) {
  await db.tx(async (q) => {
    const g = await load(q, actor, id, true);
    mustBeLive(g, now);
    if (g.state !== "answering" || g.round !== input.round) throw changed();
    const rows = await answersOf(q, id);
    if (rows.some((r) => r.by === actor.id && r.round === g.round)) throw new Refusal(409, "আপনার উত্তর আগেই রাখা হয়েছে।");
    const before = rows.filter((r) => r.by === actor.id).at(-1)?.answers;
    const missing = g.openFields.filter((f) => !plainValue(input.values[f] ?? ""));
    if (missing.length) throw new Refusal(422, "সবগুলো উত্তর দিন।", Object.fromEntries(missing.map((f) => [f, `${FIELDS[f].label} দিন`])));
    // Fields that already matched keep their value, whatever the form sends.
    const values = Object.fromEntries(FIELD_KEYS.map((f) => [f, g.openFields.includes(f) ? input.values[f]!.trim() : before![f]])) as Values;
    await q.query("insert into agreement_answers(agreement_id, profile_id, round, answers, at) values ($1,$2,$3,$4::jsonb,$5)", [id, actor.id, g.round, JSON.stringify(values), now]);
    const all = await answersOf(q, id);
    if (all.filter((r) => r.round === g.round).length < 2) return;
    const result = closedRound(g, all)!;
    const wrong = result.filter((r) => r.state === "mismatch").map((r) => r.field);
    if (wrong.length) await q.query("update agreements set round = round + 1, open_fields = $2 where id = $1", [id, wrong]);
    else await q.query("update agreements set state = $2, open_fields = '{}' where id = $1", [id, result.some((r) => r.state === "review") ? "review" : "confirming"]);
    const text = wrong.length ? `${g.title}: ${wrong.map((f) => FIELDS[f].label).join(", ")} মেলেনি। আবার দেখুন।` : result.some((r) => r.state === "review") ? `${g.title}: অফিসের তথ্য অসম্পূর্ণ, কর্মকর্তা দেখবেন।` : `${g.title}: সব মিলেছে। এবার নিশ্চিত করুন।`;
    for (const who of [g.candidateId, g.scribeId]) await tell(q, who, text, `/agreements/${id}`, now);
    if (!wrong.length && result.some((r) => r.state === "review")) await tell(q, g.officerId, `${g.title} পরীক্ষার অফিসের তথ্য অসম্পূর্ণ। যাচাই আটকে আছে।`, "/office/review?tab=scribes", now);
  });
}

export async function confirmAgreement(db: Db, actor: Actor, id: string, now: Date) {
  await db.tx(async (q) => {
    const g = await load(q, actor, id, true);
    mustBeLive(g, now);
    if (g.state === "done") return;
    if (g.state !== "confirming") throw changed();
    await q.query("insert into agreement_confirmations(agreement_id, profile_id, at) values ($1,$2,$3) on conflict do nothing", [id, actor.id, now]);
    const people = await q.query<{ by: string }>("select profile_id as by from agreement_confirmations where agreement_id = $1", [id]);
    if (![g.candidateId, g.scribeId].every((who) => people.some((p) => p.by === who))) return;
    await q.query("update agreements set state = 'done', done_at = $2 where id = $1", [id, now]);
    for (const who of [g.candidateId, g.scribeId, g.officerId]) await tell(q, who, `${g.title} পরীক্ষার তথ্যে দুজনেই একমত ও নিশ্চিত।`, who === g.officerId ? "/office/review?tab=scribes" : `/agreements/${id}`, now);
  });
}

export async function leaveAgreement(db: Db, actor: Actor, id: string, now: Date) {
  await db.tx(async (q) => {
    const g = await load(q, actor, id, true);
    if (g.endedAt) return;
    await q.query("update agreements set state = 'ended', ended_at = $2, end_reason = 'left' where id = $1", [id, now]);
    await tell(q, g.officerId, `${g.title} পরীক্ষার যাচাই থেকে একজন বেরিয়ে গেছেন।`, "/office/review?tab=scribes", now);
    await tell(q, actor.id === g.candidateId ? g.scribeId : g.candidateId, `${g.title} পরীক্ষার যাচাই বন্ধ হয়েছে। অফিস আবার খুলতে পারে।`, `/agreements/${id}`, now);
  });
}

/** Called whenever the paper, the length or the person changes. Old answers and confirmations stop counting. */
export async function endAgreements(q: Queryable, bookingId: string, reason: EndReason, now: Date) {
  await q.query("update agreements set state = 'ended', ended_at = $2, end_reason = $3 where booking_id = $1 and ended_at is null", [bookingId, now, reason]);
}
