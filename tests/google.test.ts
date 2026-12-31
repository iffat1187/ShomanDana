import { afterEach, expect, it, vi } from "vitest";
import { googleAccount, googleKeys, startGoogleSession, startTrip } from "@/server/google";
import { readSession, startSession } from "@/server/sessions";
import { T0, freshDb } from "./helpers";

const keys = { id: "client", secret: "secret" };
const { trip } = startTrip("client", "http://localhost:3001", "");
const good = { iss: "https://accounts.google.com", aud: "client", exp: T0.getTime() / 1000 + 60, nonce: trip.nonce, sub: "42" };
const reply = (claims: object) => vi.stubGlobal("fetch", vi.fn(async () => Response.json({ id_token: `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.x` })));
const ask = () => googleAccount(keys, "http://localhost:3001", "code", trip, T0);
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("stays off until both keys are set", () => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "x"); vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
  expect(googleKeys()).toBeNull();
});

it("trusts only an answer made for this app and this visit", async () => {
  reply(good);
  expect(await ask()).toBe("42");
  for (const wrong of [{ iss: "https://example.com" }, { aud: "other" }, { nonce: "old" }, { exp: T0.getTime() / 1000 - 1 }, { sub: "" }]) {
    reply({ ...good, ...wrong });
    expect(await ask()).toBeNull();
  }
  vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 400 })));
  expect(await ask()).toBeNull();
});

it("gives each account one family profile, keeps no Google details, and honours a closed account", async () => {
  const db = await freshDb();
  const first = await startGoogleSession(db, "client", "account-42", T0);
  const again = await startGoogleSession(db, "client", "account-42", T0);
  const other = await startGoogleSession(db, "client", "account-43", T0);
  const [a, b, c] = await Promise.all([first, again, other].map((s) => readSession(db, s!.token, T0)));
  expect(a).toMatchObject({ role: "family", branchId: null });
  expect(b!.id).toBe(a!.id);
  expect(c!.id).not.toBe(a!.id);
  const [row] = await db.query<{ username: string }>("select * from profiles where id = $1", [a!.id]);
  expect(JSON.stringify(row)).not.toContain("account-42");
  expect(await startSession(db, row!.username, "none", T0)).toBeNull();
  await db.query("update profiles set active = false where id = $1", [a!.id]);
  expect(await startGoogleSession(db, "client", "account-42", T0)).toBeNull();
});
