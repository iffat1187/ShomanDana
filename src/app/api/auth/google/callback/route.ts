import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, HOME, keepSession, safePath } from "@/server/auth";
import { getDb } from "@/server/db";
import { FLOW_COOKIE, START_PATH, googleConfig, googleSubject, readFlow, siteOrigin, startGoogleSession } from "@/server/google";
import { endSession } from "@/server/sessions";

/** Google returns here. Any mismatch goes back to sign-in with a message and no session. */
export async function GET(request: NextRequest) {
  const config = googleConfig();
  if (!config) return new Response("Not found", { status: 404 });
  const origin = siteOrigin(request.url);
  const jar = await cookies();
  const flow = readFlow(jar.get(FLOW_COOKIE)?.value);
  jar.delete({ name: FLOW_COOKIE, path: START_PATH });
  const next = safePath(flow?.next);
  const back = (google: "stopped" | "failed" | "closed") => {
    if (google !== "stopped") console.warn(JSON.stringify({ event: "denied", status: 401 }));
    return NextResponse.redirect(`${origin}/login?${new URLSearchParams({ google, ...(next ? { next } : {}) })}`);
  };

  const query = request.nextUrl.searchParams;
  if (!flow || query.get("state") !== flow.state) return back("failed");
  if (query.get("error") === "access_denied") return back("stopped");
  const code = query.get("code");
  if (!code) return back("failed");
  try {
    const now = new Date();
    const subject = await googleSubject(config, flow, code, origin, now);
    if (!subject) return back("failed");
    const db = await getDb();
    const session = await startGoogleSession(db, subject, now);
    if (!session) return back("closed");
    await endSession(db, jar.get(COOKIE)?.value);
    await keepSession(session.token);
    return NextResponse.redirect(origin + (next ?? HOME[session.role]));
  } catch (error) {
    console.error("Google sign-in failed:", error instanceof Error ? error.name : "unknown");
    return back("failed");
  }
}
