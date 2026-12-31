"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { COOKIE, HOME, safePath } from "../auth";
import { getDb } from "../db";
import { Refusal } from "../errors";
import { Reader, attempt } from "../form";
import { SESSION_HOURS, endSession, startSession } from "../sessions";

export async function signIn(_: FormState, data: FormData): Promise<FormState> {
  return attempt(async () => {
    const r = new Reader(data);
    const username = r.text("username", "ব্যবহারকারীর নাম লিখুন", 60);
    const password = r.text("password", "পাসওয়ার্ড লিখুন", 200);
    r.check();
    const jar = await cookies();
    const db = await getDb();
    const session = await startSession(db, username, password, new Date());
    if (!session) throw new Refusal(401, "নাম বা পাসওয়ার্ড মেলেনি। আবার দেখে লিখুন।");
    await endSession(db, jar.get(COOKIE)?.value);
    jar.set(COOKIE, session.token, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && Boolean(process.env.VERCEL),
      path: "/", maxAge: SESSION_HOURS * 3600,
    });
    redirect(safePath(data.get("next")) ?? HOME[session.role]);
  });
}

export async function signOut() {
  const jar = await cookies();
  await endSession(await getDb(), jar.get(COOKIE)?.value);
  jar.delete(COOKIE);
  redirect("/login?bye=1");
}
