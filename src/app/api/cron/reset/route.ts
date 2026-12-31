import { timingSafeEqual } from "node:crypto";
import { getDb } from "@/server/db";
import { resetDemo } from "@/server/seed";

/** Vercel calls this nightly with the CRON_SECRET header. Nobody else can. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== wanted.length || !timingSafeEqual(given, wanted)) return new Response("Not found", { status: 404 });
  await resetDemo(await getDb(), new Date());
  return Response.json({ ok: true });
}
