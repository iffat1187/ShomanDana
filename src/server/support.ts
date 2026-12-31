import { DAY, addDays, dhakaDay } from "@/domain/format";
import type { GapRow } from "@/domain/gaps";
import type { Capacity, CaseState, CorrectionField, Followup, IncidentKind, IncidentState, Kind, Need, ResourceFormat, TaskOwner } from "@/domain/options";
import { ageBand } from "@/domain/options";
import type { CostLine } from "@/domain/plan";
import type { Db, Queryable } from "./db";
import { Refusal, changed, notFound } from "./errors";
import { withOpening } from "./openings";
import { closeLapsed } from "./requests";
import type { Actor } from "./sessions";

export const HELPER_DAYS = 14;
const only = (actor: Actor, role: Actor["role"]) => { if (actor.role !== role) throw notFound(); };

// ---- A worker the family has let in (S05) ----

export async function allowWorker(db: Db, actor: Actor, caseId: string, id: string, now: Date) {
  only(actor, "family");
  await db.tx(async (q) => {
    const [c] = await q.query("select id from cases where id = $1 and family_id = $2 for update", [caseId, actor.id]);
    if (!c) throw notFound();
    if ((await q.query("select 1 from assignments where id = $1", [id])).length) return;
    await q.query("update assignments set ended_at = until_at where case_id = $1 and ended_at is null and until_at <= $2", [caseId, now]);
    const [w] = await q.query<{ id: string }>("select id from profiles where role = 'worker' and active order by username limit 1");
    if (!w) throw new Refusal(409, "এখন কোনো সমাজকর্মী নেই।");
    const made = await q.query("insert into assignments(id, case_id, worker_id, granted_at, until_at) values ($1,$2,$3,$4,$5) on conflict do nothing returning id",
      [id, caseId, w.id, now, new Date(now.getTime() + HELPER_DAYS * DAY)]);
    if (!made.length) throw changed();
  });
}

export async function stopWorker(db: Db, actor: Actor, caseId: string, now: Date) {
  only(actor, "family");
  await db.query("update assignments a set ended_at = $3 from cases c where c.id = a.case_id and a.case_id = $1 and c.family_id = $2 and a.ended_at is null", [caseId, actor.id, now]);
}

export type HelpView = { worker: string; until: Date } | null;
export type Note = { id: string; kind: Followup; note: string; at: Date };

export async function caseHelp(db: Db, actor: Actor, caseId: string, now: Date): Promise<{ help: HelpView; notes: Note[] }> {
  only(actor, "family");
  const [help] = await db.query<{ worker: string; until: Date }>(
    `select p.alias as worker, a.until_at as until from assignments a join cases c on c.id = a.case_id join profiles p on p.id = a.worker_id
     where a.case_id = $1 and c.family_id = $2 and a.ended_at is null and a.until_at > $3`, [caseId, actor.id, now]);
  const notes = await db.query<Note>("select f.id, f.kind, f.note, f.at from followups f join cases c on c.id = f.case_id where f.case_id = $1 and c.family_id = $2 order by f.at", [caseId, actor.id]);
  return { help: help ?? null, notes };
}

export type WorkItem = { caseId: string; reference: string; kind: Kind; ageBand: string; needs: Need[]; state: CaseState; until: Date; dueAt: Date | null; visitAt: Date | null; notes: Note[] };

export async function listWork(db: Db, actor: Actor, now: Date): Promise<WorkItem[]> {
  only(actor, "worker");
  await closeLapsed(db, now);
  const rows = await db.query<{ id: string; kind: Kind; age: number; needs: Need[]; state: CaseState; until_at: Date; due_at: Date | null; visit_at: Date | null }>(
    `select c.id, c.kind, c.age, c.needs, c.state, a.until_at, r.due_at, r.visit_at from assignments a join cases c on c.id = a.case_id
     left join referrals r on r.case_id = c.id and r.status in ('sent','offered')
     where a.worker_id = $1 and a.ended_at is null and a.until_at > $2 order by (c.state = 'needs_option') desc, coalesce(r.visit_at, r.due_at)`, [actor.id, now]);
  const notes = rows.length ? await db.query<Note & { case_id: string }>("select id, case_id, kind, note, at from followups where case_id = any($1::uuid[]) and worker_id = $2 order by at", [rows.map((r) => r.id), actor.id]) : [];
  return rows.map((r) => ({
    caseId: r.id, reference: r.id.slice(0, 6).toUpperCase(), kind: r.kind, ageBand: ageBand(r.age), needs: r.needs, state: r.state, until: r.until_at,
    dueAt: r.due_at, visitAt: r.visit_at, notes: notes.filter((n) => n.case_id === r.id),
  }));
}

export async function addFollowup(db: Db, actor: Actor, caseId: string, input: { id: string; kind: Followup; note: string }, now: Date) {
  only(actor, "worker");
  const done = await db.query(
    `insert into followups(id, case_id, worker_id, kind, note, at)
     select $1, a.case_id, a.worker_id, $4, $5, $6 from assignments a where a.case_id = $2 and a.worker_id = $3 and a.ended_at is null and a.until_at > $6
     on conflict (id) do update set kind = followups.kind returning id`, [input.id, caseId, actor.id, input.kind, input.note, now]);
  if (!done.length) throw notFound();
}

// ---- Corrections and evidence (S12, S15) ----

export async function reportCorrection(db: Db, actor: Actor, input: { id: string; serviceId: string; field: CorrectionField; detail: string }, now: Date) {
  only(actor, "family");
  const [s] = await db.query("select 1 from services where id = $1 and public", [input.serviceId]);
  if (!s) throw notFound();
  await db.query("insert into corrections(id, service_id, reporter_id, field, detail, at) values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing", [input.id, input.serviceId, actor.id, input.field, input.detail, now]);
}

export type Correction = { id: string; serviceId: string; title: string; org: string; branchId: string; field: CorrectionField; detail: string; state: "open" | "confirmed" | "rejected"; answer: string; at: Date };
const CORRECTION = `select k.id, k.service_id as "serviceId", s.title, o.name as org, s.branch_id as "branchId", k.field, k.detail, k.state, k.answer, k.at
  from corrections k join services s on s.id = k.service_id join branches b on b.id = s.branch_id join organizations o on o.id = b.org_id`;

export async function myCorrections(db: Db, actor: Actor, serviceId: string): Promise<Correction[]> {
  only(actor, "family");
  return db.query<Correction>(`${CORRECTION} where k.reporter_id = $1 and k.service_id = $2 order by k.at desc`, [actor.id, serviceId]);
}

export async function openCorrections(db: Db, actor: Actor): Promise<Correction[]> {
  only(actor, "verifier");
  return db.query<Correction>(`${CORRECTION} where k.state = 'open' order by k.at`);
}

async function affiliation(q: Queryable, actor: Actor): Promise<string | null> {
  const [p] = await q.query<{ b: string | null }>("select affiliated_branch_id as b from profiles where id = $1", [actor.id]);
  return p?.b ?? null;
}
export { affiliation };

/** Fields a verifier found out of date. Shown without the report or the reporter. */
export async function doubtedFields(db: Db, serviceId: string): Promise<CorrectionField[]> {
  return (await db.query<{ field: CorrectionField }>("select distinct field from corrections where service_id = $1 and state = 'confirmed'", [serviceId])).map((r) => r.field);
}

const OWN = "এই প্রতিষ্ঠানের সঙ্গে আপনার সম্পর্ক আছে, তাই সিদ্ধান্ত অন্য যাচাইকারী নেবেন।";

export async function decideCorrection(db: Db, actor: Actor, id: string, input: { state: "confirmed" | "rejected"; answer: string }, now: Date) {
  only(actor, "verifier");
  await db.tx(async (q) => {
    const [k] = await q.query<{ state: string; branch_id: string }>("select k.state, s.branch_id from corrections k join services s on s.id = k.service_id where k.id = $1 for update of k", [id]);
    if (!k) throw notFound();
    if (k.branch_id === (await affiliation(q, actor))) throw new Refusal(403, OWN);
    if (k.state !== "open") throw changed();
    await q.query("update corrections set state = $2, answer = $3, decided_by = $4, decided_at = $5 where id = $1", [id, input.state, input.answer, actor.id, now]);
  });
}

export async function reviewEvidence(db: Db, actor: Actor, serviceId: string, input: { id: string; status: "verified" | "suspended"; days: number; note: string }, now: Date) {
  only(actor, "verifier");
  await db.tx(async (q) => {
    const [s] = await q.query<{ branch_id: string }>("select branch_id from services where id = $1 for update", [serviceId]);
    if (!s) throw notFound();
    if (s.branch_id === (await affiliation(q, actor))) throw new Refusal(403, OWN);
    await withOpening(q, serviceId, now, () => q.query(
      `insert into service_checks(id, service_id, status, evidence_ref, scope, checked_at, valid_until, reviewed_by, note)
       values ($1,$2,$3,'ডেমো প্রমাণপত্র','শুধু এই সেবা',$4,$5,$6,$7) on conflict (id) do nothing`,
      [input.id, serviceId, input.status, now, addDays(dhakaDay(now), input.days), actor.id, input.note]));
  });
}

export async function setCapacity(db: Db, actor: Actor, serviceId: string, capacity: Capacity, now: Date) {
  if (actor.role !== "staff" || !actor.branchId) throw notFound();
  await db.tx(async (q) => {
    const [own] = await q.query("select id from services where id = $1 and branch_id = $2 for update", [serviceId, actor.branchId]);
    if (!own) throw notFound();
    await withOpening(q, serviceId, now, () => q.query("update services set capacity = $2, capacity_at = $3, updated_at = $3 where id = $1", [serviceId, capacity, now]));
  });
}

// ---- Private reports (S26, S27) ----

export async function reportIncident(db: Db, actor: Actor, input: { id: string; kind: IncidentKind; detail: string; urgent: boolean }, now: Date) {
  only(actor, "family");
  await db.query(
    `insert into incidents(id, reporter_id, kind, detail, urgent, assigned_to, at, updated_at)
     select $1,$2,$3,$4,$5, p.id, $6, $6 from profiles p where p.role = 'safety' and p.active order by p.username limit 1 on conflict (id) do nothing`,
    [input.id, actor.id, input.kind, input.detail, input.urgent, now]);
  if (!(await db.query("select 1 from incidents where id = $1 and reporter_id = $2", [input.id, actor.id])).length) throw new Refusal(409, "অভিযোগ নেওয়ার মতো কেউ এখন নেই। বিপদে থাকলে ৯৯৯ বা ১০৯৮-এ ফোন করুন।");
}

export type Incident = { id: string; kind: IncidentKind; detail: string; urgent: boolean; state: IncidentState; at: Date; actions: { id: string; note: string; state: IncidentState; at: Date }[] };

async function withActions(db: Db, rows: Omit<Incident, "actions">[]): Promise<Incident[]> {
  const acts = rows.length ? await db.query<{ id: string; incident_id: string; note: string; state: IncidentState; at: Date }>(
    "select id, incident_id, note, after_state as state, at from incident_actions where incident_id = any($1::uuid[]) order by at", [rows.map((r) => r.id)]) : [];
  return rows.map((r) => ({ ...r, actions: acts.filter((a) => a.incident_id === r.id) }));
}

export async function assignedIncidents(db: Db, actor: Actor): Promise<Incident[]> {
  only(actor, "safety");
  return withActions(db, await db.query("select id, kind, detail, urgent, state, at from incidents where assigned_to = $1 order by (state = 'resolved'), urgent desc, at", [actor.id]));
}

/** The person who reported sees that it moved, not the officer's private notes. */
export async function myIncidents(db: Db, actor: Actor): Promise<{ id: string; kind: IncidentKind; state: IncidentState; at: Date }[]> {
  only(actor, "family");
  return db.query("select id, kind, state, at from incidents where reporter_id = $1 order by at desc", [actor.id]);
}

export async function actOnIncident(db: Db, actor: Actor, incidentId: string, input: { id: string; note: string; state: "acting" | "resolved" }, now: Date) {
  only(actor, "safety");
  await db.tx(async (q) => {
    const [i] = await q.query<{ state: string }>("select state from incidents where id = $1 and assigned_to = $2 for update", [incidentId, actor.id]);
    if (!i) throw notFound();
    if ((await q.query("select 1 from incident_actions where id = $1", [input.id])).length) return;
    if (i.state === "resolved") throw changed();
    await q.query("insert into incident_actions(id, incident_id, actor_id, note, after_state, at) values ($1,$2,$3,$4,$5,$6)", [input.id, incidentId, actor.id, input.note, input.state, now]);
    await q.query("update incidents set state = $2, updated_at = $3 where id = $1", [incidentId, input.state, now]);
  });
}

// ---- The family's plan (S21, S24, S25) ----

export type Task = { id: string; title: string; owner: TaskOwner; dueOn: string; done: boolean };
export type Goal = { id: string; title: string; kind: Kind; caseId: string | null; caseState: CaseState | null; dueAt: Date | null; visitAt: Date | null; tasks: Task[]; costs: (CostLine & { id: string })[] };

export async function listGoals(db: Db, actor: Actor, now: Date): Promise<Goal[]> {
  only(actor, "family");
  await closeLapsed(db, now);
  const rows = await db.query<Omit<Goal, "tasks" | "costs">>(
    `select g.id, g.title, g.kind, g.case_id as "caseId", c.state as "caseState", r.due_at as "dueAt", r.visit_at as "visitAt" from goals g
     left join cases c on c.id = g.case_id left join referrals r on r.case_id = c.id and r.status in ('sent','offered') where g.family_id = $1 order by g.at`, [actor.id]);
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const tasks = await db.query<Task & { goal_id: string }>(`select id, goal_id, title, owner, due_on as "dueOn", done_at is not null as done from goal_tasks where goal_id = any($1::uuid[]) order by done_at is not null, due_on, title`, [ids]);
  const costs = await db.query<CostLine & { id: string; goal_id: string }>("select id, goal_id, label, kind, amount_bdt as amount, period, confirmed from goal_costs where goal_id = any($1::uuid[]) order by kind, label", [ids]);
  return rows.map((g) => ({ ...g, tasks: tasks.filter((t) => t.goal_id === g.id), costs: costs.filter((c) => c.goal_id === g.id) }));
}

const QUESTIONS: Partial<Record<Kind, string[]>> & { all: string[] } = {
  all: ["প্রথম দিন কে সঙ্গে থাকতে পারবেন তা জানা", "যাওয়া-আসার পথ ও খরচ জানা"],
  education: ["শিক্ষক কীভাবে শিশুর সঙ্গে যোগাযোগ করবেন তা জানা"], therapy: ["প্রতিবার কত সময় লাগবে তা জানা"], scribe: ["পরীক্ষার আগে শ্রুতিলেখকের সঙ্গে অনুশীলনের দিন ঠিক করা"],
};

export async function addGoal(db: Db, actor: Actor, input: { id: string; title: string; kind: Kind; caseId?: string }, now: Date) {
  only(actor, "family");
  await db.tx(async (q) => {
    if (input.caseId && !(await q.query("select 1 from cases where id = $1 and family_id = $2", [input.caseId, actor.id])).length) throw notFound();
    const made = await q.query("insert into goals(id, family_id, title, kind, case_id, at) values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing returning id", [input.id, actor.id, input.title, input.kind, input.caseId ?? null, now]);
    if (!made.length) return;
    for (const title of [...(QUESTIONS[input.kind] ?? []), ...QUESTIONS.all]) {
      await q.query("insert into goal_tasks(id, goal_id, title, owner, due_on) values (gen_random_uuid(),$1,$2,'family',$3)", [input.id, title, addDays(dhakaDay(now), 7)]);
    }
  });
}

async function ownGoal(q: Queryable, actor: Actor, goalId: string) {
  only(actor, "family");
  if (!(await q.query("select 1 from goals where id = $1 and family_id = $2", [goalId, actor.id])).length) throw notFound();
}

export async function addTask(db: Db, actor: Actor, goalId: string, t: { id: string; title: string; owner: TaskOwner; dueOn: string }) {
  await ownGoal(db, actor, goalId);
  await db.query("insert into goal_tasks(id, goal_id, title, owner, due_on) values ($1,$2,$3,$4,$5) on conflict (id) do nothing", [t.id, goalId, t.title, t.owner, t.dueOn]);
}

export async function setTask(db: Db, actor: Actor, taskId: string, done: boolean, now: Date) {
  only(actor, "family");
  const hit = await db.query("update goal_tasks t set done_at = $3 from goals g where g.id = t.goal_id and t.id = $1 and g.family_id = $2 returning t.id", [taskId, actor.id, done ? now : null]);
  if (!hit.length) throw notFound();
}

export async function addCost(db: Db, actor: Actor, goalId: string, c: CostLine & { id: string }) {
  await ownGoal(db, actor, goalId);
  if (c.kind === "support" && c.amount === null) throw new Refusal(422, "সহায়তার টাকার অঙ্ক লিখুন।", { amount: "টাকার অঙ্ক লিখুন" });
  await db.query("insert into goal_costs(id, goal_id, label, kind, amount_bdt, period, confirmed) values ($1,$2,$3,$4,$5,$6,$7) on conflict (id) do nothing", [c.id, goalId, c.label, c.kind, c.amount, c.period, c.confirmed]);
}

export async function dropPlanItem(db: Db, actor: Actor, what: "goal" | "cost", id: string) {
  only(actor, "family");
  const hit = what === "goal"
    ? await db.query("delete from goals where id = $1 and family_id = $2 returning id", [id, actor.id])
    : await db.query("delete from goal_costs c using goals g where g.id = c.goal_id and c.id = $1 and g.family_id = $2 returning c.id", [id, actor.id]);
  if (!hit.length) throw notFound();
}

// ---- Materials (S30) ----

export type Resource = { id: string; title: string; format: ResourceFormat; body: string; source: string; reviewedOn: string };

export async function listResources(db: Db, format: ResourceFormat | undefined, now: Date): Promise<Resource[]> {
  return db.query<Resource>(
    `select id, title, format, body, source, reviewed_on as "reviewedOn" from resources
     where usage_rights in ('own','permitted') and expires_on >= $1::date and ($2::text is null or format = $2) order by code`, [dhakaDay(now), format ?? null]);
}

export async function heldBackResources(db: Db, now: Date): Promise<number> {
  const [r] = await db.query<{ n: number }>("select count(*)::int as n from resources where usage_rights = 'unclear' or expires_on < $1::date", [dhakaDay(now)]);
  return r!.n;
}

// ---- Oversight (S28, E58) ----

export async function serviceGaps(db: Db, actor: Actor): Promise<GapRow[]> {
  only(actor, "admin");
  // One row per case, however many institutions were tried.
  return db.query<GapRow>("select kind, area, count(*)::int as cases, count(*) filter (where state <> 'started')::int as waiting from cases group by kind, area order by waiting desc, kind, area");
}

export type AccountRow = { id: string; username: string; alias: string; role: Actor["role"]; active: boolean };

export async function listAccounts(db: Db, actor: Actor): Promise<AccountRow[]> {
  only(actor, "admin");
  return db.query<AccountRow>("select id, username, alias, role, active from profiles where username <> 'history' order by role, username");
}

export async function setAccount(db: Db, actor: Actor, id: string, active: boolean, logId: string, now: Date) {
  only(actor, "admin");
  if (id === actor.id) throw new Refusal(403, "নিজের অ্যাকাউন্টের অনুমতি নিজে বদলানো যায় না।");
  await db.tx(async (q) => {
    const [p] = await q.query<{ username: string }>("update profiles set active = $2 where id = $1 and role <> 'admin' and username <> 'history' returning username", [id, active]);
    if (!p) throw notFound();
    if (!active) await q.query("delete from sessions where profile_id = $1", [id]);
    await q.query("insert into admin_log(id, actor_id, action, at) values ($1,$2,$3,$4) on conflict (id) do nothing", [logId, actor.id, `${active ? "চালু" : "বন্ধ"}: ${p.username}`, now]);
  });
}

export async function adminLog(db: Db, actor: Actor): Promise<{ id: string; action: string; at: Date }[]> {
  only(actor, "admin");
  return db.query("select id, action, at from admin_log order by at desc limit 8");
}
