import { createHash, randomBytes } from "node:crypto";
import type { Role } from "@/domain/demo";
import { hours } from "@/domain/format";
import type { Db } from "./db";
import { checkPassword, hashPassword } from "./passwords";

export const SESSION_HOURS = 12;

export type Actor = { id: string; alias: string; role: Role; branchId: string | null };

const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const NOBODY = hashPassword(randomBytes(12).toString("hex"));

export async function startSession(db: Db, username: string, password: string, now: Date) {
  const [p] = await db.query<{ id: string; password_hash: string; role: Role }>(
    "select id, password_hash, role from profiles where username = $1 and active", [username.trim().toLowerCase()]);
  // An unknown name takes as long as a wrong password.
  const ok = await checkPassword(password, p?.password_hash ?? (await NOBODY));
  if (!p || !ok) return null;
  return { token: await openSession(db, p.id, now), role: p.role };
}

/** Only for a person whose identity has just been checked. */
export async function openSession(db: Db, profileId: string, now: Date): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.query("delete from sessions where expires_at < $1", [now]);
  await db.query("insert into sessions(token_hash, profile_id, expires_at) values ($1,$2,$3)",
    [digest(token), profileId, new Date(now.getTime() + hours(SESSION_HOURS))]);
  return token;
}

export async function readSession(db: Db, token: string | undefined, now: Date): Promise<Actor | null> {
  if (!token) return null;
  const [r] = await db.query<{ id: string; alias: string; role: Role; branch_id: string | null }>(
    `select p.id, p.alias, p.role, p.branch_id from sessions s join profiles p on p.id = s.profile_id
     where s.token_hash = $1 and s.expires_at > $2 and p.active`, [digest(token), now]);
  return r ? { id: r.id, alias: r.alias, role: r.role, branchId: r.branch_id } : null;
}

export async function endSession(db: Db, token: string | undefined) {
  if (token) await db.query("delete from sessions where token_hash = $1", [digest(token)]);
}
