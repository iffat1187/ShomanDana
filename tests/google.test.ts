import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Db } from "@/server/db";
import { consentUrl, googleConfig, googleSubject, newFlow, packFlow, readFlow, startGoogleSession } from "@/server/google";
import { getCase, listInbox, sendRequest } from "@/server/requests";
import { readSession, startSession } from "@/server/sessions";
import { resetDemo } from "@/server/seed";
import { T0, actor, freshDb, sendInput } from "./helpers";

const config = { id: "client", secret: "hush" };
const flow = newFlow("/cases");
const origin = "https://example.test";
const good = { iss: "https://accounts.google.com", aud: "client", nonce: flow.nonce, exp: T0.getTime() / 1000 + 60, sub: "1001", email: "someone@example.test" };
const google = (claims: object, status = 200) => vi.fn<typeof fetch>(async () =>
  Response.json({ id_token: `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.x` }, { status }));
const subject = (claims: object, status?: number) => googleSubject(config, flow, "code", origin, T0, google(claims, status));

describe("asking Google", () => {
  it("is off until both values are set", () => {
    expect(googleConfig({ GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: " " })).toBeNull();
    expect(googleConfig({ GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b" })).toEqual({ id: "a", secret: "b" });
  });
  it("sends the challenge and never the verifier or the secret", async () => {
    const url = consentUrl(config, flow, origin);
    const q = new URL(url).searchParams;
    expect(q.get("redirect_uri")).toBe(`${origin}/api/auth/google/callback`);
    expect(q.get("code_challenge")).toBe(createHash("sha256").update(flow.verifier).digest("base64url"));
    expect(url).not.toContain(flow.verifier);
    expect(url).not.toContain("hush");
    const send = google(good);
    await googleSubject(config, flow, "code", origin, T0, send);
    expect(String(send.mock.calls[0]![1]!.body)).toContain(`code_verifier=${flow.verifier}`);
  });
  it("reads back its own cookie and refuses a broken one", () => {
    expect(readFlow(packFlow(flow))).toEqual(flow);
    for (const bad of [undefined, "", "junk", Buffer.from("null").toString("base64url"), Buffer.from("{}").toString("base64url")]) expect(readFlow(bad)).toBeNull();
  });
  it("accepts only a current token made for this site and this attempt", async () => {
    expect(await subject(good)).toBe("1001");
    for (const wrong of [{ iss: "https://evil.test" }, { aud: "other" }, { nonce: "old" }, { nonce: undefined }, { exp: T0.getTime() / 1000 - 1 }, { sub: "" }, { sub: undefined }]) {
      expect(await subject({ ...good, ...wrong }), JSON.stringify(wrong)).toBeNull();
    }
    expect(await subject(good, 400)).toBeNull();
  });
});

describe("the account behind it", () => {
  let db: Db;
  beforeAll(async () => { db = await freshDb(); });
  afterAll(() => db.close());
  const enter = async (sub: string) => (await readSession(db, (await startGoogleSession(db, sub, T0))!.token, T0))!;

  it("is one family account per Google id, with no name or email kept", async () => {
    const first = await enter("1001"), again = await enter("1001"), other = await enter("1002");
    expect(first).toMatchObject({ role: "family", branchId: null });
    expect(again.id).toBe(first.id);
    expect(other.id).not.toBe(first.id);
    const [row] = await db.query("select * from profiles where id = $1", [first.id]);
    expect(JSON.stringify(row)).not.toContain("@");
  });
  it("cannot be opened with a password", async () => {
    const [p] = await db.query<{ username: string }>("select username from profiles where google_sub = '1001'");
    for (const guess of ["none", "", "dana-demo-2026"]) expect(await startSession(db, p!.username, guess, T0)).toBeNull();
  });
  it("can never be given another role", async () => {
    await expect(db.query("update profiles set role = 'admin' where google_sub = '1001'")).rejects.toThrow();
  });
  it("sends its own request, sees nobody else's, and is not staff", async () => {
    const mine = await enter("1001"), other = await enter("1002");
    const { caseId } = await sendRequest(db, mine, await sendInput(db, "A1"), T0);
    expect(await getCase(db, mine, caseId, T0)).toBeTruthy();
    for (const stranger of [other, await actor(db, "family1")]) await expect(getCase(db, stranger, caseId, T0)).rejects.toMatchObject({ status: 404 });
    await expect(listInbox(db, mine, T0)).rejects.toMatchObject({ status: 404 });
  });
  it("still works after the nightly reset, and stops when an admin closes it", async () => {
    const mine = await enter("1001");
    await resetDemo(db, T0);
    expect((await enter("1001")).id).toBe(mine.id);
    await db.query("update profiles set active = false where id = $1", [mine.id]);
    expect(await startGoogleSession(db, "1001", T0)).toBeNull();
  });
});
