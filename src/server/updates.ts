import type { Queryable } from "./db";

/** A short note for one person. Never put a name, a contact or a private reason in it. */
export async function tell(q: Queryable, profileId: string, body: string, href: string, at: Date) {
  await q.query("insert into updates(profile_id, body, href, at) values ($1,$2,$3,$4)", [profileId, body, href, at]);
}
