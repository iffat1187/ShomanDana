import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Db } from "./db";
import { openSession } from "./sessions";

/** Google sign-in: the authorization code flow with PKCE. It only ever opens a family account. */
export const FLOW_COOKIE = "sd_google";
export const FLOW_SECONDS = 600;
export const START_PATH = "/api/auth/google";
export const CALLBACK_PATH = `${START_PATH}/callback`;

export type Config = { id: string; secret: string };
export type Flow = { state: string; nonce: string; verifier: string; next: string };

/** Null until both values are set, and then the button is not shown. */
export function googleConfig(env: Record<string, string | undefined> = process.env): Config | null {
  const id = env.GOOGLE_CLIENT_ID?.trim(), secret = env.GOOGLE_CLIENT_SECRET?.trim();
  return id && secret ? { id, secret } : null;
}

/** Google accepts only registered addresses, so the live site always uses its main one. */
export function siteOrigin(requestUrl: string): string {
  const live = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.VERCEL && live ? `https://${live}` : new URL(requestUrl).origin;
}

const random = () => randomBytes(32).toString("base64url");
export const newFlow = (next: string): Flow => ({ state: random(), nonce: random(), verifier: random(), next });
export const packFlow = (flow: Flow) => Buffer.from(JSON.stringify(flow)).toString("base64url");

export function readFlow(raw: string | undefined): Flow | null {
  try {
    const f = JSON.parse(Buffer.from(raw ?? "", "base64url").toString("utf8")) as Partial<Flow> | null;
    return f && f.state && f.nonce && f.verifier ? { state: f.state, nonce: f.nonce, verifier: f.verifier, next: f.next ?? "" } : null;
  } catch {
    return null;
  }
}

export function consentUrl(config: Config, flow: Flow, origin: string): string {
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: config.id, response_type: "code", redirect_uri: origin + CALLBACK_PATH,
    scope: "openid email", // Google asks for one of email or profile. The email is not read.
    state: flow.state, nonce: flow.nonce, prompt: "select_account",
    code_challenge: createHash("sha256").update(flow.verifier).digest("base64url"), code_challenge_method: "S256",
  })}`;
}

/** Trades the one-time code for the account's Google id. Null when anything does not match. */
export async function googleSubject(config: Config, flow: Flow, code: string, origin: string, now: Date, send: typeof fetch = fetch): Promise<string | null> {
  const reply = await send("https://oauth2.googleapis.com/token", {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      code, client_id: config.id, client_secret: config.secret, code_verifier: flow.verifier,
      redirect_uri: origin + CALLBACK_PATH, grant_type: "authorization_code",
    }),
  });
  if (!reply.ok) return null;
  const { id_token: token } = (await reply.json()) as { id_token?: unknown };
  if (typeof token !== "string") return null;
  // The token comes straight from Google over HTTPS, so its claims are checked and its signature need not be.
  const c = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")) as Record<string, unknown>;
  const valid = (c.iss === "https://accounts.google.com" || c.iss === "accounts.google.com")
    && c.aud === config.id && c.nonce === flow.nonce
    && typeof c.exp === "number" && c.exp * 1000 > now.getTime()
    && typeof c.sub === "string" && c.sub.length > 0 && c.sub.length <= 255;
  return valid ? (c.sub as string) : null;
}

/** Opens the family account for this Google id, making it the first time. Null if an admin has closed it. */
export async function startGoogleSession(db: Db, subject: string, now: Date) {
  const code = randomUUID().slice(0, 8);
  // 'none' matches no password, so this account can only be opened through Google.
  await db.query(
    `insert into profiles(username, password_hash, alias, role, google_sub) values ($1,'none',$2,'family',$3)
     on conflict (google_sub) do nothing`, [`google-${code}`, `পরিবার ${code}`, subject]);
  const [p] = await db.query<{ id: string }>("select id from profiles where google_sub = $1 and active", [subject]);
  return p ? { token: await openSession(db, p.id, now), role: "family" as const } : null;
}
