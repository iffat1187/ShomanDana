import { cookies } from "next/headers";
import { TRIP, cookieRules, safePath } from "@/server/auth";
import { googleKeys, siteOrigin, startTrip } from "@/server/google";

/** Sends the person to Google. */
export async function GET(request: Request) {
  const origin = siteOrigin(request);
  const keys = googleKeys();
  if (!keys) return Response.redirect(`${origin}/login?google=failed`, 303);
  const { search, searchParams } = new URL(request.url);
  // The cookie below must belong to the address Google returns to.
  if (process.env.VERCEL && request.headers.get("host") !== new URL(origin).host) return Response.redirect(`${origin}/api/auth/google${search}`, 303);
  const { trip, url } = startTrip(keys.id, origin, safePath(searchParams.get("next")) ?? "");
  (await cookies()).set(TRIP, JSON.stringify(trip), { ...cookieRules(), maxAge: 600 });
  return new Response(null, { status: 303, headers: { Location: url, "Cache-Control": "no-store" } });
}
