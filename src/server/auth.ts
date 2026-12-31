import "server-only";
import { cookies } from "next/headers";
import { notFound as missing, redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@/domain/demo";
import { getDb, type Db } from "./db";
import { Refusal } from "./errors";
import { SESSION_HOURS, endSession, readSession, type Actor } from "./sessions";

export const COOKIE = "sd_session";
export const TRIP = "sd_google";

export const cookieRules = () => ({
  httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" && Boolean(process.env.VERCEL), path: "/",
});

/** Replaces any earlier session in this browser. */
export async function keepSession(db: Db, session: { token: string }) {
  const jar = await cookies();
  await endSession(db, jar.get(COOKIE)?.value);
  jar.set(COOKIE, session.token, { ...cookieRules(), maxAge: SESSION_HOURS * 3600 });
}

export const HOME: Record<Role, string> = {
  family: "/cases", staff: "/inbox", admin: "/admin",
  worker: "/work", verifier: "/review", safety: "/safety",
  candidate: "/exam-home", officer: "/office/review", scribe: "/scribe/invites", centre: "/centre",
};

/** The signed-in person, always read from the server's own session record. */
export const currentActor = cache(async (): Promise<Actor | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? readSession(await getDb(), token, new Date()) : null;
});

/** For pages. Signed-out visitors go to sign-in; the wrong role sees "not found". */
export async function pageActor(path: string, ...roles: Role[]): Promise<Actor> {
  const actor = await currentActor();
  if (!actor) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (!roles.includes(actor.role)) missing();
  return actor;
}

/** For actions. */
export async function actionActor(...roles: Role[]): Promise<Actor> {
  const actor = await currentActor();
  if (!actor) throw new Refusal(401, "আপনার প্রবেশের সময় শেষ হয়েছে। আবার প্রবেশ করুন।");
  if (!roles.includes(actor.role)) throw new Refusal(403, "এই কাজের অনুমতি আপনার অ্যাকাউন্টে নেই।");
  return actor;
}

/** Only paths inside this site. */
export function safePath(raw: unknown): string | null {
  return typeof raw === "string" && /^\/(?![/\\])[\w\-/?=&.%]*$/.test(raw) ? raw : null;
}
