import { ARRIVAL_TEXT, HELP, RECIPIENTS, readiness, safeCounts, type HelpKind, type Ready, type Condition, type Recipient, type ShiftCount } from "@/domain/day";
import { ADJUSTMENTS, finishOf, type Adjustment, type Slot } from "@/domain/exam";
import { DAY, dhakaDay, hours, showDay, toBangla } from "@/domain/format";
import { LANGUAGES, type Language } from "@/domain/options";
import type { PairRole } from "@/domain/pairing";
import type { Db, Queryable } from "./db";
import { Refusal, changed, notFound } from "./errors";
import { bookings, isActive, isCurrent, officeReference, type Booking } from "./scribes";
import type { Actor } from "./sessions";
import { tell } from "./updates";

// ---- One paper on its day (E31, E32) ----

type Note = { revision: number; content: string[]; sentAt: Date; seenAt: Date | null };
export type DayPaper = Slot & {
  entryId: string; candidateId: string; officerId: string; exam: string; reference: string; accepted: boolean; seen: boolean; asked: boolean; language: Language; revision: number; centreCode: string;
  supports: { kind: Adjustment; state: string; minutes: number | null }[]; bookings: Booking[]; agreed: string[]; note: Note | null;
  current: string[]; state: Ready; missing: Condition[]; advice: string[]; meeting: string; practice: boolean;
};

/** What the centre must prepare. Written from the office's decisions, so an old note can be recognised. */
const contentOf = (supports: DayPaper["supports"], own: Booking[]) => [
  ...supports.filter((s) => s.state === "approved").map((s) => `${ADJUSTMENTS[s.kind].label}${s.minutes ? `, ${toBangla(s.minutes)} মিনিট` : ""}`),
  ...own.filter(isCurrent).map((b) => `${b.role === "primary" ? "প্রধান" : "বিকল্প"} শ্রুতিলেখক ${b.scribe}`),
];

async function dayPapers(q: Queryable, where: string, params: unknown[]): Promise<DayPaper[]> {
  type Row = Slot & Pick<DayPaper, "entryId" | "candidateId" | "officerId" | "exam" | "language" | "revision" | "centreCode"> & { id: string; entryState: string; seenRevision: number; asked: boolean; noteRevision: number | null; content: string[] | null; sentAt: Date | null; seenAt: Date | null };
  const rows = await q.query<Row>(
    `select ep.id, ep.id::text as key, p.subject as title, t.id as "entryId", t.candidate_id as "candidateId", e.officer_id as "officerId", e.title as exam, t.writing_language as language, t.state as "entryState", p.revision, ep.seen_revision as "seenRevision",
       c.code as "centreCode", c.name as centre, 'কক্ষ ' || v.room as place, v.meeting_point as meeting, v.report_at as "reportAt", v.start_at as "startAt", v.end_at as "endAt",
       coalesce((select minutes from adjustments a where a.entry_id = t.id and a.kind = 'extra_time' and a.state = 'approved'), 0) as extra,
       exists (select 1 from nominations n where n.entry_id = t.id) as asked, k.paper_revision as "noteRevision", k.content, k.sent_at as "sentAt", k.seen_at as "seenAt"
     from entry_papers ep join entries t on t.id = ep.entry_id join exams e on e.id = t.exam_id join papers p on p.id = ep.paper_id
     join paper_versions v on v.paper_id = p.id and v.revision = p.revision join centres c on c.id = v.centre_id left join centre_notes k on k.entry_paper_id = ep.id
     where ${where} order by v.report_at, t.id`, params);
  const ids = rows.map((r) => r.id);
  const [supports, all, agreed, practice] = await Promise.all([
    q.query<{ entryId: string; kind: Adjustment; state: string; minutes: number | null }>(`select entry_id as "entryId", kind, state, minutes from adjustments where entry_id = any($1::uuid[]) order by kind`, [rows.map((r) => r.entryId)]),
    bookings(q, "ep.id = any($1::uuid[])", [ids]),
    q.query<{ id: string }>("select g.booking_id as id from agreements g join bookings b on b.id = g.booking_id join entry_papers ep on ep.id = b.entry_paper_id join papers p on p.id = ep.paper_id where g.state = 'done' and g.paper_revision = p.revision and b.entry_paper_id = any($1::uuid[])", [ids]),
    q.query<{ id: string }>("select m.booking_id as id from meetings m join bookings b on b.id = m.booking_id where b.entry_paper_id = any($1::uuid[])", [ids]),
  ]);
  return rows.map(({ entryState, seenRevision, noteRevision, content, sentAt, seenAt, ...r }) => {
    const own = all.filter((b) => b.entryPaperId === r.id && isActive(b)), mine = supports.filter((s) => s.entryId === r.entryId);
    const current = contentOf(mine, own), primary = own.find((b) => b.role === "primary");
    const note = noteRevision === null ? null : { revision: noteRevision, content: content!, sentAt: sentAt!, seenAt };
    const fresh = note && note.revision === r.revision && JSON.stringify(note.content) === JSON.stringify(current);
    const facts = {
      accepted: entryState === "accepted", seen: seenRevision === r.revision, asked: r.asked,
      pendingSupports: mine.filter((s) => s.state === "asked").length, primary: !primary ? null : isCurrent(primary) ? "approved" as const : "waiting" as const,
      standby: own.some((b) => b.role === "standby" && isCurrent(b)), agreed: Boolean(primary && agreed.some((g) => g.id === primary.id)),
      note: !note ? "none" as const : !fresh ? "old" as const : note.seenAt ? "seen" as const : "sent" as const,
    };
    return { ...r, reference: officeReference(r.entryId), accepted: facts.accepted, seen: facts.seen, supports: mine, bookings: own, agreed: agreed.map((g) => g.id), note, current, practice: Boolean(primary && practice.some((m) => m.id === primary.id)), ...readiness(facts) };
  });
}

export async function entryDay(db: Db, actor: Actor, entryId: string): Promise<DayPaper[]> {
  if (actor.role !== "candidate") throw notFound();
  return dayPapers(db, "t.id = $1 and t.candidate_id = $2", [entryId, actor.id]);
}

const officerOnly = (actor: Actor) => { if (actor.role !== "officer") throw notFound(); };
/** The next seven days, with the papers that need the office first. */
export async function officeWeek(db: Db, actor: Actor, now: Date): Promise<DayPaper[]> {
  officerOnly(actor);
  const rows = await dayPapers(db, "e.officer_id = $1 and v.end_at > $2 and v.report_at < $3", [actor.id, now, new Date(Date.parse(`${dhakaDay(now)}T00:00:00+06:00`) + 8 * DAY)]);
  const office = (p: DayPaper) => p.missing.filter((m) => m.office).length;
  return rows.sort((a, b) => Number(office(b) > 0) - Number(office(a) > 0) || a.reportAt.getTime() - b.reportAt.getTime() || office(b) - office(a));
}
export async function sendNote(db: Db, actor: Actor, id: string, now: Date) {
  officerOnly(actor);
  await db.tx(async (q) => {
    await q.query("select id from entry_papers where id = $1 for update", [id]);
    const [p] = await dayPapers(q, "ep.id = $1 and e.officer_id = $2", [id, actor.id]);
    if (!p) throw notFound();
    if (!p.accepted) throw new Refusal(409, "আগে আবেদনটির সিদ্ধান্ত দিন।");
    await q.query(
      `insert into centre_notes(entry_paper_id, paper_revision, content, sent_by, sent_at) values ($1,$2,$3::jsonb,$4,$5)
       on conflict (entry_paper_id) do update set paper_revision = excluded.paper_revision, content = excluded.content, sent_by = excluded.sent_by, sent_at = excluded.sent_at, seen_by = null, seen_at = null`,
      [id, p.revision, JSON.stringify(p.current), actor.id, now]);
    for (const c of await q.query<{ id: string }>("select id from profiles where role = 'centre' and active and centre_code = $1", [p.centreCode])) await tell(q, c.id, `আবেদন ${p.reference}, ${p.title}: অফিসের লিখিত নোটিশ এসেছে।`, "/centre", now);
  });
}

// ---- The centre desk (E40) ----

type Arrival = { id: string; entryPaperId: string; bookingId: string | null; at: Date };
export type Roster = Omit<DayPaper, "candidateId" | "officerId" | "agreed" | "advice" | "missing" | "state"> & {
  arrivals: Arrival[]; helpMissing: boolean; reported: boolean; people: { id: string; code: string; role: PairRole; arrived: Date | null }[]; candidateAt: Date | null; today: boolean;
};
async function myCentre(q: Queryable, actor: Actor): Promise<{ code: string; name: string }> {
  const [c] = actor.role === "centre" ? await q.query<{ code: string; name: string }>("select c.code, c.name from centres c join profiles p on p.centre_code = c.code where p.id = $1 and p.active", [actor.id]) : [];
  if (!c) throw notFound();
  return c;
}
/** Today first, and papers whose help has not arrived before the rest. Reasons and private notes are left out. */
export async function centreDesk(db: Db, actor: Actor, now: Date): Promise<{ centre: string; today: Roster[]; coming: Roster[] }> {
  const centre = await myCentre(db, actor);
  const start = Date.parse(`${dhakaDay(now)}T00:00:00+06:00`);
  const papers = await dayPapers(db, "c.code = $1 and t.state = 'accepted' and v.report_at >= $2 and v.report_at < $3", [centre.code, new Date(start), new Date(start + 8 * DAY)]);
  const [arrivals, open] = await Promise.all([
    db.query<Arrival>(`select id, entry_paper_id as "entryPaperId", booking_id as "bookingId", at from checkins where voided_at is null and entry_paper_id = any($1::uuid[])`, [papers.map((p) => p.key)]),
    db.query<{ id: string }>("select entry_id as id from help_cases where kind = 'absent' and closed_at is null and entry_id = any($1::uuid[])", [papers.map((p) => p.entryId)]),
  ]);
  const rows = papers.map((p): Roster => {
    const { candidateId, officerId, agreed, advice, missing, state, ...safe } = p;
    void [candidateId, officerId, agreed, advice, missing, state];
    const own = arrivals.filter((a) => a.entryPaperId === p.key);
    const people = p.bookings.filter(isCurrent).map((b) => ({ id: b.id, code: b.scribe, role: b.role, arrived: own.find((a) => a.bookingId === b.id)?.at ?? null }));
    return { ...safe, bookings: [], arrivals: own, people, candidateAt: own.find((a) => !a.bookingId)?.at ?? null, reported: open.some((h) => h.id === p.entryId), today: dhakaDay(p.reportAt) === dhakaDay(now), helpMissing: p.asked && !people.some((x) => x.role === "primary" && x.arrived) };
  });
  const urgent = (r: Roster) => Number(r.reported) * 2 + Number(r.helpMissing);
  return { centre: centre.name, today: rows.filter((r) => r.today).sort((a, b) => urgent(b) - urgent(a) || a.reportAt.getTime() - b.reportAt.getTime()), coming: rows.filter((r) => !r.today) };
}

async function centrePaper(q: Queryable, actor: Actor, id: string): Promise<DayPaper> {
  const centre = await myCentre(q, actor);
  await q.query("select id from entry_papers where id = $1 for update", [id]);
  const [p] = await dayPapers(q, "ep.id = $1 and c.code = $2 and t.state = 'accepted'", [id, centre.code]);
  if (!p) throw notFound();
  return p;
}
export async function seeNote(db: Db, actor: Actor, id: string, now: Date) {
  await db.tx(async (q) => {
    const p = await centrePaper(q, actor, id);
    if (!p.note) throw changed();
    await q.query("update centre_notes set seen_by = $2, seen_at = $3 where entry_paper_id = $1 and seen_at is null", [id, actor.id, now]);
  });
}

/** Arrival is recorded by the centre only, on the exam's own day, after the person's papers were checked. */
export async function checkIn(db: Db, actor: Actor, a: { id: string; entryPaperId: string; bookingId: string | null }, now: Date) {
  await db.tx(async (q) => {
    const p = await centrePaper(q, actor, a.entryPaperId);
    if (dhakaDay(p.reportAt) !== dhakaDay(now)) throw new Refusal(409, `হাজিরা নেওয়া যাবে শুধু ${showDay(p.reportAt)}।`);
    if (a.bookingId && !p.bookings.some((b) => b.id === a.bookingId && isCurrent(b))) throw new Refusal(409, "এই শ্রুতিলেখকের অনুমোদন এখন নেই। অফিসে জানান।");
    const made = await q.query("insert into checkins(id, entry_paper_id, booking_id, by_id, at) values ($1,$2,$3,$4,$5) on conflict do nothing returning id", [a.id, a.entryPaperId, a.bookingId, actor.id, now]);
    if (!made.length) return;
    if (a.bookingId) { await tell(q, p.candidateId, `${p.title}: আপনার শ্রুতিলেখক কেন্দ্রে পৌঁছেছেন।`, `/entries/${p.entryId}/day`, now); return; }
    const [consent] = await q.query<{ recipient: Recipient }>("select recipient from arrival_consents where candidate_id = $1", [p.candidateId]);
    if (consent) await tell(q, p.candidateId, `নমুনা বার্তা, ${RECIPIENTS[consent.recipient]}ের কাছে যেত: “${ARRIVAL_TEXT}”`, "/updates", now);
  });
}
export async function undoCheckIn(db: Db, actor: Actor, id: string, now: Date) {
  await db.tx(async (q) => {
    const [c] = await q.query<{ paper: string }>("select entry_paper_id as paper from checkins where id = $1 and voided_at is null", [id]);
    if (!c) throw notFound();
    await centrePaper(q, actor, c.paper);
    await q.query("update checkins set voided_at = $2, voided_by = $3 where id = $1", [id, now, actor.id]);
  });
}
export async function centreReport(db: Db, actor: Actor, entryPaperId: string, id: string, now: Date) {
  await db.tx(async (q) => {
    const p = await centrePaper(q, actor, entryPaperId);
    if (dhakaDay(p.reportAt) !== dhakaDay(now)) throw new Refusal(409, "এটি শুধু পরীক্ষার দিনে জানানো যায়।");
    await openCase(q, actor, { id, entryId: p.entryId, kind: "absent", note: "কেন্দ্র থেকে জানানো" }, now);
  });
}

// ---- Asking for help (E38) ----

export type HelpCase = { id: string; kind: HelpKind; note: string; owner: string; answer: string; nextAt: Date; times: number; at: Date; answeredAt: Date | null; closedAt: Date | null; exam: string; entryId: string; reference: string };
const CASE = `select h.id, h.kind, h.note, o.alias as owner, h.answer, h.next_at as "nextAt", h.times, h.at, h.answered_at as "answeredAt", h.closed_at as "closedAt", e.title as exam, h.entry_id as "entryId", upper(left(h.entry_id::text, 6)) as reference
  from help_cases h join profiles o on o.id = h.owner_id join entries t on t.id = h.entry_id join exams e on e.id = t.exam_id`;
export async function myHelp(db: Db, actor: Actor): Promise<HelpCase[]> {
  if (actor.role !== "candidate") throw notFound();
  return db.query<HelpCase>(`${CASE} where t.candidate_id = $1 order by h.closed_at is not null, h.at desc`, [actor.id]);
}
export async function officeHelp(db: Db, actor: Actor): Promise<HelpCase[]> {
  officerOnly(actor);
  return db.query<HelpCase>(`${CASE} where h.owner_id = $1 and h.closed_at is null order by h.next_at`, [actor.id]);
}

async function openCase(q: Queryable, by: Actor, h: { id: string; entryId: string; kind: HelpKind; note: string }, now: Date): Promise<boolean> {
  // Asking twice at once waits here, then finds the first case.
  const [e] = await q.query<{ officer: string }>("select e.officer_id as officer from entries t join exams e on e.id = t.exam_id where t.id = $1 for update of t", [h.entryId]);
  if (!e) throw notFound();
  const [open] = await q.query<{ id: string }>("select id from help_cases where entry_id = $1 and kind = $2 and closed_at is null", [h.entryId, h.kind]);
  if (open) {
    await q.query("update help_cases set times = times + 1, note = case when $2 = '' or $2 = note then note else left(note || case when note = '' then '' else E'\\n' end || $2, 1200) end where id = $1", [open.id, h.note]);
    return false;
  }
  // The officer who decided on the support does not judge a complaint about it.
  const [other] = h.kind === "missed" ? await q.query<{ id: string }>("select id from profiles where role = 'officer' and active and id <> $1 order by username limit 1", [e.officer]) : [];
  const owner = other?.id ?? e.officer;
  await q.query("insert into help_cases(id, entry_id, kind, note, owner_id, next_at, opened_by, at) values ($1,$2,$3,$4,$5,$6,$7,$8)", [h.id, h.entryId, h.kind, h.note, owner, new Date(now.getTime() + hours(HELP[h.kind].wait)), by.id, now]);
  await tell(q, owner, `আবেদন ${officeReference(h.entryId)}: ${HELP[h.kind].label}।`, "/office/review?tab=help", now);
  return true;
}
export async function askHelp(db: Db, actor: Actor, h: { id: string; entryId: string; kind: HelpKind; note: string }, now: Date): Promise<boolean> {
  if (actor.role !== "candidate") throw notFound();
  return db.tx(async (q) => {
    if (!(await q.query("select 1 from entries where id = $1 and candidate_id = $2", [h.entryId, actor.id])).length) throw notFound();
    return openCase(q, actor, h, now);
  });
}
export async function answerHelp(db: Db, actor: Actor, id: string, a: { answer: string; nextAt: Date; close: boolean }, now: Date) {
  officerOnly(actor);
  if (!a.close && a.nextAt <= now) throw new Refusal(422, "পরের খবরের সময় সামনে হতে হবে।", { nextAt: "সামনের একটি সময় দিন" });
  await db.tx(async (q) => {
    const [h] = await q.query<{ entry_id: string; kind: HelpKind; candidate: string }>("select h.entry_id, h.kind, t.candidate_id as candidate from help_cases h join entries t on t.id = h.entry_id where h.id = $1 and h.owner_id = $2 and h.closed_at is null for update of h", [id, actor.id]);
    if (!h) throw notFound();
    await q.query("update help_cases set answer = $2, answered_at = $3, next_at = case when $4 then next_at else $5 end, closed_at = case when $4 then $3::timestamptz end where id = $1", [id, a.answer, now, a.close, a.nextAt]);
    await tell(q, h.candidate, `সাহায্যের উত্তর এসেছে: ${HELP[h.kind].label}।`, "/help", now);
  });
}
export async function closeHelp(db: Db, actor: Actor, id: string, now: Date) {
  const done = await db.query("update help_cases h set closed_at = $3 from entries t where t.id = h.entry_id and h.id = $1 and t.candidate_id = $2 and h.closed_at is null returning h.id", [id, actor.id, now]);
  if (!done.length) throw notFound();
}

// ---- Arrival message, only with consent (E48) ----

export async function arrivalConsent(db: Db, actor: Actor): Promise<Recipient | null> {
  return (await db.query<{ recipient: Recipient }>("select recipient from arrival_consents where candidate_id = $1", [actor.id]))[0]?.recipient ?? null;
}
export async function setArrivalConsent(db: Db, actor: Actor, recipient: Recipient | null, now: Date) {
  if (actor.role !== "candidate") throw notFound();
  if (recipient) await db.query("insert into arrival_consents(candidate_id, recipient, at) values ($1,$2,$3) on conflict (candidate_id) do update set recipient = excluded.recipient, at = excluded.at", [actor.id, recipient, now]);
  else await db.query("delete from arrival_consents where candidate_id = $1", [actor.id]);
}

// ---- Service that was seen (E54) and shortages (E55) ----

export type Service = { id: string; title: string; exam: string; centre: string; at: Date; minutes: number };
/** Only a centre's record of arrival counts. Being invited, accepted or approved does not. */
export async function serviceRecord(db: Db, actor: Actor, now: Date): Promise<{ served: Service[]; unproven: number }> {
  if (actor.role !== "scribe") throw notFound();
  const rows = (await bookings(db, "s.profile_id = $1", [actor.id])).filter((b) => finishOf(b) <= now);
  const seen = await db.query<{ id: string }>("select booking_id as id from checkins where voided_at is null and booking_id = any($1::uuid[])", [rows.map((b) => b.id)]);
  const served = rows.filter((b) => seen.some((s) => s.id === b.id));
  return { served: served.map((b) => ({ id: b.id, title: b.title, exam: b.exam, centre: b.centre, at: b.startAt, minutes: Math.round((finishOf(b).getTime() - b.startAt.getTime()) / 60_000) })), unproven: rows.filter((b) => b.state === "approved" && !served.includes(b)).length };
}

export async function shortage(db: Db, actor: Actor): Promise<{ shown: ShiftCount[]; hidden: boolean }> {
  officerOnly(actor);
  const papers = (await dayPapers(db, "e.officer_id = $1", [actor.id])).filter((p) => p.asked);
  const seen = await db.query<{ id: string }>("select distinct entry_paper_id as id from checkins where booking_id is not null and voided_at is null and entry_paper_id = any($1::uuid[])", [papers.map((p) => p.key)]);
  const groups = new Map<string, ShiftCount>();
  for (const p of papers) {
    const shift = `${showDay(p.startAt)}, ${(p.startAt.getUTCHours() + 6) % 24 < 12 ? "সকাল" : "বিকেল"}`, key = `${shift}|${p.language}`;
    const g = groups.get(key) ?? { shift, language: LANGUAGES[p.language], asked: 0, covered: 0, attended: 0 };
    g.asked++; g.covered += Number(p.bookings.some((b) => b.role === "primary" && isCurrent(b))); g.attended += Number(seen.some((s) => s.id === p.key));
    groups.set(key, g);
  }
  return safeCounts([...groups.values()]);
}
