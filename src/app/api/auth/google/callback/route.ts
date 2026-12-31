import { cookies } from "next/headers";
import { HOME, TRIP, keepSession, safePath } from "@/server/auth";
import { getDb } from "@/server/db";
import { googleAccount, googleKeys, readTrip, siteOrigin, startGoogleSession } from "@/server/google";

/** Google returns here. Any doubt ends at the sign-in page without a session. */
export async function GET(request: Request) {
  const origin = siteOrigin(request);
  const q = new URL(request.url).searchParams;
  const jar = await cookies();
  const trip = readTrip(jar.get(TRIP)?.value);
  jar.delete(TRIP);
  const next = safePath(trip?.next);
  const go = (path: string) => new Response(null, { status: 303, headers: { Location: origin + path, "Cache-Control": "no-store" } });
  const back = (why: "cancelled" | "failed" | "closed") => go(`/login?google=${why}${next ? `&next=${encodeURIComponent(next)}` : ""}`);

  const keys = googleKeys();
  if (!keys || !trip || q.get("state") !== trip.state) return back("failed");
  if (q.get("error")) return back(q.get("error") === "access_denied" ? "cancelled" : "failed");
  try {
    const now = new Date();
    const account = await googleAccount(keys, origin, q.get("code") ?? "", trip, now);
    if (!account) return back("failed");
    const db = await getDb();
    const session = await startGoogleSession(db, keys.id, account, now);
    if (!session) return back("closed");
    await keepSession(db, session);
    return go(next ?? HOME[session.role]);
  } catch (error) {
    console.error("Google sign-in failed:", error instanceof Error ? error.name : "unknown");
    return back("failed");
  }
}
