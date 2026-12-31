import type { Prefs } from "@/domain/suggest";
import type { AgeBand, Area, Kind, Need, Period } from "@/domain/options";
import type { Db } from "./db";
import { getService, type Service } from "./catalogue";
import { notFound } from "./errors";
import type { Actor } from "./sessions";

const only = (actor: Actor) => { if (actor.role !== "family") throw notFound(); };

// ---- Search defaults the family chose to keep (H2) ----

export async function getPrefs(db: Db, actor: Actor): Promise<Prefs | null> {
  only(actor);
  const [p] = await db.query<{ age_band: AgeBand; area: Area; needs: Need[]; goal: Kind; budget_bdt: number | null; period: Period }>("select * from family_prefs where profile_id = $1", [actor.id]);
  return p ? { band: p.age_band, area: p.area, needs: p.needs, goal: p.goal, budget: p.budget_bdt, period: p.period } : null;
}
export async function savePrefs(db: Db, actor: Actor, p: Prefs, now: Date) {
  only(actor);
  await db.query(
    `insert into family_prefs(profile_id, age_band, area, needs, goal, budget_bdt, period, updated_at) values ($1,$2,$3,$4,$5,$6,$7,$8)
     on conflict (profile_id) do update set age_band = excluded.age_band, area = excluded.area, needs = excluded.needs, goal = excluded.goal,
       budget_bdt = excluded.budget_bdt, period = excluded.period, updated_at = excluded.updated_at`,
    [actor.id, p.band, p.area, p.needs, p.goal, p.budget, p.period, now]);
}
export async function clearPrefs(db: Db, actor: Actor) {
  only(actor);
  await db.query("delete from family_prefs where profile_id = $1", [actor.id]);
}

// ---- Saved services and seat news (H4) ----

/** Service number to whether seat news is on. */
export async function savedMap(db: Db, actor: Actor): Promise<Record<string, boolean>> {
  only(actor);
  const rows = await db.query<{ id: string; alert: boolean }>("select service_id as id, alert from saved_services where profile_id = $1", [actor.id]);
  return Object.fromEntries(rows.map((r) => [r.id, r.alert]));
}

export type SavedService = { id: string; title: string; alert: boolean; service: Service | null };
/** A service that has left the public list stays here by name, so the family can remove it. */
export async function listSaved(db: Db, actor: Actor): Promise<SavedService[]> {
  only(actor);
  const rows = await db.query<{ id: string; title: string; alert: boolean }>("select s.id, s.title, v.alert from saved_services v join services s on s.id = v.service_id where v.profile_id = $1 order by v.saved_at desc, s.code", [actor.id]);
  return Promise.all(rows.map(async (r) => ({ ...r, service: await getService(db, r.id) })));
}

export async function saveService(db: Db, actor: Actor, serviceId: string, now: Date) {
  only(actor);
  if (!(await getService(db, serviceId))) throw notFound();
  await db.query("insert into saved_services(profile_id, service_id, saved_at) values ($1,$2,$3) on conflict do nothing", [actor.id, serviceId, now]);
}
export async function dropService(db: Db, actor: Actor, serviceId: string) {
  only(actor);
  await db.query("delete from saved_services where profile_id = $1 and service_id = $2", [actor.id, serviceId]);
}
export async function setAlert(db: Db, actor: Actor, serviceId: string, on: boolean) {
  only(actor);
  const done = await db.query("update saved_services set alert = $3 where profile_id = $1 and service_id = $2 returning service_id", [actor.id, serviceId, on]);
  if (!done.length) throw notFound();
}

export type Viewer = { who: "guest" | "family" | null; saved: Record<string, boolean> };
/** What the person looking at a public page may do with it. Staff roles get neither saving nor comparing. */
export async function viewer(db: Db, actor: Actor | null): Promise<Viewer> {
  if (!actor) return { who: "guest", saved: {} };
  return actor.role === "family" ? { who: "family", saved: await savedMap(db, actor) } : { who: null, saved: {} };
}
