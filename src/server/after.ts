import type { NextKind, Outcome } from "@/domain/day";
import { dhakaDay } from "@/domain/format";
import type { Db } from "./db";
import { Refusal, notFound } from "./errors";
import type { Actor } from "./sessions";

const only = (actor: Actor) => { if (actor.role !== "candidate") throw notFound(); };

export type ResultRow = { entryId: string; exam: string; authority: string; ended: Date; resultOn: string | null; recheckUntil: string | null; outcome: Outcome | null; note: string | null; papers: string[]; language: "bn" | "en"; extra: number };
/** Finished exams, with what the candidate wrote about them. No other role has a way to read this. */
export async function finishedExams(db: Db, actor: Actor, now: Date): Promise<ResultRow[]> {
  only(actor);
  return db.query<ResultRow>(
    `select t.id as "entryId", e.title as exam, e.authority, max(v.end_at) as ended, e.result_on::text as "resultOn", e.recheck_until::text as "recheckUntil", r.outcome, r.note, array_agg(p.subject order by v.start_at) as papers, t.writing_language as language,
       coalesce((select minutes from adjustments a where a.entry_id = t.id and a.kind = 'extra_time' and a.state = 'approved'), 0) as extra
     from entries t join exams e on e.id = t.exam_id join entry_papers ep on ep.entry_id = t.id join papers p on p.id = ep.paper_id join paper_versions v on v.paper_id = p.id and v.revision = p.revision
     left join results r on r.entry_id = t.id where t.candidate_id = $1 group by t.id, e.id, r.entry_id having max(v.end_at) < $2 order by max(v.end_at) desc`, [actor.id, now]);
}
export async function saveResult(db: Db, actor: Actor, entryId: string, r: { outcome: Outcome; note: string } | null, now: Date) {
  if (!(await finishedExams(db, actor, now)).some((e) => e.entryId === entryId)) throw notFound();
  if (!r) await db.query("delete from results where entry_id = $1", [entryId]);
  else await db.query("insert into results(entry_id, outcome, note, at) values ($1,$2,$3,$4) on conflict (entry_id) do update set outcome = excluded.outcome, note = excluded.note, at = excluded.at", [entryId, r.outcome, r.note, now]);
}

export type NextStep = { id: string; kind: NextKind; title: string; due: string; doneAt: Date | null };
export async function nextSteps(db: Db, actor: Actor): Promise<NextStep[]> {
  only(actor);
  return db.query<NextStep>(`select id, kind, title, due_on::text as due, done_at as "doneAt" from next_steps where candidate_id = $1 order by done_at is not null, due_on, at`, [actor.id]);
}
export async function addNext(db: Db, actor: Actor, s: { id: string; kind: NextKind; title: string; due: string }, now: Date) {
  only(actor);
  if (s.due < dhakaDay(now)) throw new Refusal(422, "সামনের একটি দিন দিন।", { due: "আজ বা পরের দিন বেছে নিন" });
  await db.query("insert into next_steps(id, candidate_id, kind, title, due_on, at) values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing", [s.id, actor.id, s.kind, s.title, s.due, now]);
}
export async function finishNext(db: Db, actor: Actor, id: string, drop: boolean, now: Date) {
  only(actor);
  const done = drop ? await db.query("delete from next_steps where id = $1 and candidate_id = $2 returning id", [id, actor.id])
    : await db.query("update next_steps set done_at = coalesce(done_at, $3) where id = $1 and candidate_id = $2 returning id", [id, actor.id, now]);
  if (!done.length) throw notFound();
}
