import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { safePath, secureCookie } from "@/server/auth";
import { FLOW_COOKIE, FLOW_SECONDS, START_PATH, consentUrl, googleConfig, newFlow, packFlow, siteOrigin } from "@/server/google";

/** Sends the visitor to Google, remembering this attempt in a short-lived cookie. */
export async function GET(request: NextRequest) {
  const config = googleConfig();
  if (!config) return new Response("Not found", { status: 404 });
  const origin = siteOrigin(request.url);
  const next = safePath(request.nextUrl.searchParams.get("next")) ?? "";
  // The cookie must be set on the address that Google returns to.
  if (request.nextUrl.origin !== origin) return NextResponse.redirect(`${origin}${START_PATH}?${new URLSearchParams({ next })}`);
  const flow = newFlow(next);
  (await cookies()).set(FLOW_COOKIE, packFlow(flow), { httpOnly: true, sameSite: "lax", secure: secureCookie(), path: START_PATH, maxAge: FLOW_SECONDS });
  return NextResponse.redirect(consentUrl(config, flow, origin));
}
