import type { Db, Queryable } from "./db";
import { notFound } from "./errors";
import type { Actor } from "./sessions";

/** A short note for one person. Never put a name, a contact or a private reason in it. */
export async function tell(q: Queryable, profileId: string, body: string, href: string, at: Date) {
  await q.query("insert into updates(profile_id, body, href, at) values ($1,$2,$3,$4)", [profileId, body, href, at]);
}

export type Update = { id: string; body: string; href: string; at: Date; readAt: Date | null };
export const listUpdates = (db: Db, actor: Actor) =>
  db.query<Update>(`select id::text, body, href, at, read_at as "readAt" from updates where profile_id = $1 order by read_at is not null, at desc, id desc limit 100`, [actor.id]);
export async function countUnread(db: Db, actor: Actor): Promise<number> {
  return Number((await db.query<{ n: string }>("select count(*) as n from updates where profile_id = $1 and read_at is null", [actor.id]))[0]!.n);
}
export async function markRead(db: Db, actor: Actor, id: string | null, now: Date) {
  if (id === null) { await db.query("update updates set read_at = $2 where profile_id = $1 and read_at is null", [actor.id, now]); return; }
  const done = await db.query("update updates set read_at = coalesce(read_at, $3) where id = $1 and profile_id = $2 returning id", [id, actor.id, now]);
  if (!done.length) throw notFound();
}
