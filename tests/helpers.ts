import { randomUUID } from "node:crypto";
import { openPglite, openPostgres, migrate, type Db } from "@/server/db";
import { resetDemo } from "@/server/seed";
import type { Actor } from "@/server/sessions";
import { listServices } from "@/server/catalogue";
import { sharedFields } from "@/domain/shared";
import { type NewNeed, type SendInput } from "@/server/requests";
import type { Kind } from "@/domain/options";

export const T0 = new Date("2027-01-04T04:00:00Z"); // 10 AM in Dhaka

/** In-memory PostgreSQL by default. TEST_DATABASE_URL runs the same tests on a real server. */
export async function freshDb(): Promise<Db> {
  const url = process.env.TEST_DATABASE_URL;
  const db = url ? await openPostgres(url) : await openPglite();
  if (url) await db.script("drop schema public cascade; create schema public;");
  await migrate(db);
  await resetDemo(db, T0);
  return db;
}

export async function actor(db: Db, username: string): Promise<Actor> {
  const [p] = await db.query<{ id: string; alias: string; role: Actor["role"]; branch_id: string | null }>("select * from profiles where username = $1", [username]);
  return { id: p!.id, alias: p!.alias, role: p!.role, branchId: p!.branch_id };
}

export async function serviceId(db: Db, code: string): Promise<string> {
  return (await listServices(db)).find((s) => s.code === code)!.id;
}

export const MEENA: NewNeed = { age: 8, area: "savar", needs: ["picture"], budget: 500, period: "month" };

export async function sendInput(db: Db, code: string, extra: Partial<SendInput> = {}, kind: Kind = "education"): Promise<SendInput> {
  return {
    requestId: randomUUID(), serviceId: await serviceId(db, code), need: extra.caseId ? undefined : MEENA, consent: true,
    fields: sharedFields(kind, Boolean(extra.scribeId)), ...extra,
  };
}
