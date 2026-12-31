import { createHash, randomBytes } from "node:crypto";
import type { Db } from "./db";
import { openSession } from "./sessions";

/** Google sign-in is off until both keys are set. */
export function googleKeys(): { id: string; secret: string } | null {
  const id = process.env.GOOGLE_CLIENT_ID?.trim(), secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return id && secret ? { id, secret } : null;
}

export const CALLBACK = "/api/auth/google/callback";
const sha = (text: string, as: "hex" | "base64url") => createHash("sha256").update(text).digest(as);

/** Google only returns to addresses listed in its console, so the live site always uses its main address. */
export function siteOrigin(request: Request): string {
  if (process.env.VERCEL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return `http://${request.headers.get("host") ?? "localhost:3000"}`;
}

/** What this browser keeps while the person is at Google. */
export type Trip = { state: string; nonce: string; verifier: string; next: string };

export function startTrip(clientId: string, origin: string, next: string): { trip: Trip; url: string } {
  const code = () => randomBytes(32).toString("base64url");
  const trip = { state: code(), nonce: code(), verifier: code(), next };
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  // "openid" alone returns an account number, without the name, email or photo.
  url.search = new URLSearchParams({
    client_id: clientId, redirect_uri: origin + CALLBACK, response_type: "code", scope: "openid", prompt: "select_account",
    state: trip.state, nonce: trip.nonce, code_challenge: sha(trip.verifier, "base64url"), code_challenge_method: "S256",
  }).toString();
  return { trip, url: url.toString() };
}

export function readTrip(raw: string | undefined): Trip | null {
  try {
    const t = JSON.parse(raw ?? "") as Trip;
    return [t.state, t.nonce, t.verifier, t.next].every((v) => typeof v === "string") && t.state && t.nonce && t.verifier ? t : null;
  } catch {
    return null;
  }
}

/** Swaps the one-time code for the account number. The answer comes straight from Google over HTTPS, so its claims are checked but not its signature. */
export async function googleAccount(keys: { id: string; secret: string }, origin: string, code: string, trip: Trip, now: Date): Promise<string | null> {
  const reply = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({ client_id: keys.id, client_secret: keys.secret, code, code_verifier: trip.verifier, grant_type: "authorization_code", redirect_uri: origin + CALLBACK }),
  });
  if (!reply.ok) return null;
  const { id_token: token } = (await reply.json()) as { id_token?: string };
  const claims = JSON.parse(Buffer.from(token?.split(".")[1] ?? "", "base64url").toString() || "{}") as { iss?: string; aud?: string; exp?: number; nonce?: string; sub?: string };
  const good = (claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com")
    && claims.aud === keys.id && claims.nonce === trip.nonce && (claims.exp ?? 0) * 1000 > now.getTime();
  return good && typeof claims.sub === "string" && claims.sub ? claims.sub : null;
}

/** A Google account is always a family account. Null when the Admin has closed it. */
export async function startGoogleSession(db: Db, clientId: string, account: string, now: Date) {
  const [p] = await db.query<{ id: string; role: "family"; active: boolean }>(
    `insert into profiles(username, password_hash, alias, role, google_key) values ($1, 'none', 'নতুন পরিবার', 'family', $2)
     on conflict (google_key) do update set google_key = excluded.google_key returning id, role, active`,
    [`google-${randomBytes(6).toString("hex")}`, sha(`${clientId}:${account}`, "hex")]);
  return p?.active ? openSession(db, p, now) : null;
}
