import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await (await getDb()).query("select 1");
    return Response.json({ ok: true, commit: process.env.VERCEL_GIT_COMMIT_SHA ?? "local" });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
