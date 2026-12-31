import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it, afterAll } from "vitest";
import { DAY, addDays, dhakaDay, hours } from "@/domain/format";
import { findServices, serviceAvailability, type Criteria } from "@/domain/match";
import { findScribes } from "@/domain/scribe";
import { getService, listScribes, listServices } from "@/server/catalogue";
import type { Db } from "@/server/db";
import { confirmOutcome, failedScribes, failedServices, getCase, listCases, listInbox, replyToRequest, revokeRequest, sendRequest } from "@/server/requests";
import { resetDemo } from "@/server/seed";
import type { Actor } from "@/server/sessions";
import { MEENA, T0, actor, freshDb, sendInput, serviceId } from "./helpers";

let db: Db;
let f1: Actor, f2: Actor, sa: Actor, sb: Actor;
const later = (ms: number) => new Date(T0.getTime() + ms);
const VISIT = later(2 * DAY);
const search: Criteria = { ...MEENA, kind: "education" };
const status = (n: number) => expect.objectContaining({ status: n });

beforeAll(async () => {
  db = await freshDb();
  [f1, f2, sa, sb] = await Promise.all(["family1", "family2", "school-a", "school-b"].map((u) => actor(db, u))) as [Actor, Actor, Actor, Actor];
});
// These tests count rows, so they start without the sample history.
beforeEach(async () => { await resetDemo(db, T0); await db.query("delete from cases"); });
afterAll(() => db.close());

const count = async (table: string) => (await db.query<{ n: number }>(`select count(*)::int as n from ${table}`))[0]!.n;
const codes = (m: ReturnType<typeof findServices>) => m.map((x) => `${x.service.code}:${x.result.group}`);

async function sendTo(code: string, extra = {}) {
  const receipt = await sendRequest(db, f1, await sendInput(db, code, extra), T0);
  return receipt;
}
async function declineA() {
  const { caseId, referralId } = await sendTo("A1");
  await replyToRequest(db, sa, referralId, { requestId: randomUUID(), version: 1, kind: "decline", reason: "full" }, T0);
  return caseId;
}
async function offerFromB() {
  const caseId = await declineA();
  const { referralId } = await sendTo("B1", { caseId });
  await replyToRequest(db, sb, referralId, { requestId: randomUUID(), version: 1, kind: "visit", visitAt: VISIT }, T0);
  return { caseId, referralId };
}

describe("finding services", () => {
  it("T01 matches A1 then B1 for Meena", async () => {
    expect(codes(findServices(await listServices(db), search, T0))).toEqual(["A1:now", "B1:now"]);
  });
  it("T02 shows the budget gap, keeps zero, and never treats unknown as free", async () => {
    const all = await listServices(db);
    const at400 = findServices(all, { ...search, budget: 400 }, T0);
    expect(codes(at400)).toEqual(["A1:now", "B1:blocked"]);
    expect(at400[1]!.result.budgetGap).toBe(50);
    await expect(sendRequest(db, f1, await sendInput(db, "B1", { need: { ...MEENA, budget: 400 } }), T0)).rejects.toEqual(status(422));
    expect(codes(findServices(all, { ...search, budget: 0 }, T0))).toEqual(["A1:blocked", "B1:blocked"]);
    expect(codes(findServices(all, { ...search, kind: "materials", needs: [], budget: 0 }, T0))).toEqual(["A2:ask"]);
    expect(codes(findServices(all, { ...search, kind: "reentry", needs: [], budget: 0 }, T0))).toEqual(["D1:now"]);
  });
  it("T03 blocks stale capacity, expired evidence and a waitlist", async () => {
    for (const code of ["A2", "C1", "C2"]) {
      await expect(sendRequest(db, f1, await sendInput(db, code, { need: { ...MEENA, needs: [], budget: null } }), T0)).rejects.toEqual(status(422));
    }
    expect(await count("cases")).toBe(0);
  });
  it("T14 keeps every need, even when the area is widened", async () => {
    await db.query("update services set missing = '{step_free}' where code = 'A1'");
    const found = findServices(await listServices(db), { ...search, area: "mirpur", needs: ["picture", "step_free"] }, T0, { widen: true });
    expect(codes(found)).toEqual(["B1:ask", "A1:blocked"]);
    expect(findServices(await listServices(db), { ...search, area: "mirpur" }, T0)).toEqual([]);
    await db.query("update services set missing = '{}' where code = 'A1'");
  });
  it("lets a newer suspension override an older approval", async () => {
    await db.query("insert into service_checks(service_id, status, evidence_ref, scope, checked_at, valid_until) values ($1,'suspended','x','x',$2,$3)",
      [await serviceId(db, "A1"), T0, addDays(dhakaDay(T0), 90)]);
    expect(codes(findServices(await listServices(db), search, T0))).toEqual(["B1:now", "A1:blocked"]);
  });
});

describe("consent and privacy", () => {
  it("T04 needs consent, and sends once however often the button is pressed", async () => {
    await expect(sendRequest(db, f1, await sendInput(db, "A1", { consent: false }), T0)).rejects.toEqual(status(422));
    expect(await count("cases")).toBe(0);
    const input = await sendInput(db, "A1");
    const results = await Promise.all([1, 2, 3].map(() => sendRequest(db, f1, input, T0)));
    expect(new Set(results.map((r) => r.referralId)).size).toBe(1);
    expect([await count("cases"), await count("consents"), await count("referrals"), await count("events")]).toEqual([1, 1, 1, 1]);
    await expect(sendRequest(db, f1, { ...input, need: { ...MEENA, age: 9 } }, T0)).rejects.toEqual(status(409));
  });
  it("rejects a field list the family did not review", async () => {
    await expect(sendRequest(db, f1, await sendInput(db, "A1", { fields: ["age_band"] }), T0)).rejects.toEqual(status(409));
  });
  it("T05 hides the request from other families and other schools", async () => {
    const { caseId, referralId } = await sendTo("A1");
    await expect(getCase(db, f2, caseId, T0)).rejects.toEqual(status(404));
    expect(await listCases(db, f2, T0)).toEqual([]);
    expect(await listInbox(db, sb, T0)).toEqual([]);
    await expect(replyToRequest(db, sb, referralId, { requestId: randomUUID(), version: 1, kind: "visit", visitAt: VISIT }, T0)).rejects.toEqual(status(404));
    await expect(revokeRequest(db, f2, referralId, { requestId: randomUUID(), version: 1 }, T0)).rejects.toEqual(status(404));
    await expect(listInbox(db, f1, T0)).rejects.toEqual(status(404));
    await expect(sendRequest(db, sa, await sendInput(db, "A1"), T0)).rejects.toEqual(status(403));
    const [item] = await listInbox(db, sa, T0);
    expect(item!.shared).toEqual({ ageBand: "৬–১০ বছর", needs: ["picture"] });
    expect(JSON.stringify(item)).not.toMatch(/500|budget|savar/);
  });
  it("T07 stops an old inbox page after the family withdraws", async () => {
    const { caseId, referralId } = await sendTo("A1");
    await revokeRequest(db, f1, referralId, { requestId: randomUUID(), version: 1 }, T0);
    expect(await listInbox(db, sa, T0)).toEqual([]);
    await expect(replyToRequest(db, sa, referralId, { requestId: randomUUID(), version: 1, kind: "visit", visitAt: VISIT }, T0)).rejects.toEqual(status(409));
    expect((await getCase(db, f1, caseId, T0)).state).toBe("needs_option");
  });
  it("T21 cuts access as soon as a branch loses its mandate", async () => {
    const { caseId, referralId } = await sendTo("A1");
    await db.query("update branches set mandate_state = 'suspended' where code = 'A'");
    expect(await listInbox(db, sa, T0)).toEqual([]);
    await expect(replyToRequest(db, sa, referralId, { requestId: randomUUID(), version: 1, kind: "visit", visitAt: VISIT }, T0)).rejects.toEqual(status(409));
    expect((await getCase(db, f1, caseId, T0)).attempts[0]!.status).toBe("expired");
  });
});

describe("second chance and outcome", () => {
  it("T06 shows B nothing until the family agrees again, in the same case", async () => {
    const caseId = await declineA();
    expect(await listInbox(db, sb, T0)).toEqual([]);
    const c = await getCase(db, f1, caseId, T0);
    expect(c.state).toBe("needs_option");
    expect(codes(findServices(await listServices(db), search, T0, { exclude: failedServices(c) }))).toEqual(["B1:now"]);
    await sendTo("B1", { caseId });
    expect(await listInbox(db, sb, T0)).toHaveLength(1);
    expect(await listInbox(db, sa, T0)).toEqual([]);
    expect(await count("cases")).toBe(1);
    expect(await count("referrals")).toBe(2);
    expect((await getService(db, await serviceId(db, "A2")))!.capacity).toBe("open");
  });
  it("T08 counts one start only after the family confirms, even on retry", async () => {
    const { caseId, referralId } = await offerFromB();
    expect(await count("cases where state = 'started'")).toBe(0);
    const input = { requestId: randomUUID(), referralId, version: 2, outcome: "started" as const };
    await confirmOutcome(db, f1, caseId, input, later(2 * DAY));
    await confirmOutcome(db, f1, caseId, input, later(2 * DAY));
    expect(await count("cases where state = 'started'")).toBe(1);
    await expect(sendTo("B1", { caseId })).rejects.toEqual(status(409));
  });
  it("lets the family keep looking when the service did not start", async () => {
    const { caseId, referralId } = await offerFromB();
    await confirmOutcome(db, f1, caseId, { requestId: randomUUID(), referralId, version: 2, outcome: "not_started" }, T0);
    const c = await getCase(db, f1, caseId, T0);
    expect(c.state).toBe("needs_option");
    expect(failedServices(c)).toHaveLength(2);
  });
  it("T12 accepts only one of two competing replies", async () => {
    const { referralId } = await sendTo("A1");
    const results = await Promise.allSettled([
      replyToRequest(db, sa, referralId, { requestId: randomUUID(), version: 1, kind: "visit", visitAt: VISIT }, T0),
      replyToRequest(db, sa, referralId, { requestId: randomUUID(), version: 1, kind: "decline", reason: "other" }, T0),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });
  it("T13 marks a late reply, then closes the request at 30 days", async () => {
    const { caseId, referralId } = await sendTo("A1");
    expect((await listInbox(db, sa, later(hours(49))))[0]!.late).toBe(true);
    await db.query("update branches set mandate_until = '2027-12-31'");
    expect(await listInbox(db, sa, later(30 * DAY))).toEqual([]);
    const c = await getCase(db, f1, caseId, later(30 * DAY));
    expect([c.state, c.attempts[0]!.status]).toEqual(["needs_option", "expired"]);
    await expect(replyToRequest(db, sa, referralId, { requestId: randomUUID(), version: 1, kind: "visit", visitAt: later(40 * DAY) }, later(30 * DAY))).rejects.toEqual(status(409));
  });
});

describe("finding a scribe", () => {
  const examOn = addDays(dhakaDay(T0), 7);
  const exam = { age: 15, area: "savar", needs: [], budget: null, period: "once", examOn, language: "bn", level: "ssc" } as const;
  const scribes = async () => listScribes(db, (await getService(db, await serviceId(db, "B2")))!.branchId);
  const ask = async (who: Actor, extra = {}) => sendRequest(db, who, await sendInput(db, "B2", { need: { ...exam, needs: [] }, ...extra }, "scribe"), T0);

  it("requires an open, current school service before offering any scribes", async () => {
    const school = (await getService(db, await serviceId(db, "B2")))!;
    expect(serviceAvailability(school, T0).group).toBe("now");
    for (const capacity of ["closed", "unknown", "waitlist"] as const) {
      expect(serviceAvailability({ ...school, capacity }, T0).group).not.toBe("now");
    }
    expect(serviceAvailability({ ...school, published: false }, T0).group).toBe("blocked");
    expect(serviceAvailability({ ...school, check: null }, T0).group).toBe("blocked");
    expect(serviceAvailability(school, later(8 * DAY)).group).not.toBe("now");
  });
  it("offers only free scribes within the class limit, with reasons for the rest", async () => {
    const found = findScribes(await scribes(), exam);
    expect(found.filter((f) => !f.reasons.length).map((f) => f.scribe.code)).toEqual(["শ্রু-০১", "শ্রু-০২", "শ্রু-০৫"]);
    expect(found.find((f) => f.scribe.code === "শ্রু-০৩")!.reasons).toEqual(["সেদিন ব্যস্ত"]);
    expect(found.find((f) => f.scribe.code === "শ্রু-০৪")!.reasons[0]).toContain("অষ্টম");
  });
  it("T09 rejects a past date or a missing language, then sends one request", async () => {
    await expect(ask(f2, { need: { ...exam, needs: [], examOn: dhakaDay(T0) } })).rejects.toEqual(status(422));
    await expect(ask(f2, { need: { ...exam, needs: [], language: undefined } })).rejects.toEqual(status(422));
    const bilingual = (await scribes()).find((s) => s.languages.includes("en"))!;
    await expect(ask(f2, { scribeId: bilingual.id, need: { ...exam, needs: [], language: "en" } })).rejects.toEqual(status(422));
    await ask(f2);
    const [item] = await listInbox(db, sb, T0);
    expect(item!.shared).toMatchObject({ examOn, language: "bn", level: "ssc" });
  });
  it("refuses a scribe above the limit and one already promised that day", async () => {
    const all = await scribes();
    const id = (code: string) => all.find((s) => s.code === code)!.id;
    await expect(ask(f2, { scribeId: id("শ্রু-০৪") })).rejects.toEqual(status(409));
    await ask(f2, { scribeId: id("শ্রু-০১") });
    await expect(ask(f1, { scribeId: id("শ্রু-০১") })).rejects.toEqual(status(409));
    await ask(f1, { scribeId: id("শ্রু-০২") });
  });
  it("moves to the next scribe without closing the school's service", async () => {
    const first = (await scribes()).find((s) => s.code === "শ্রু-০১")!;
    const { caseId, referralId } = await ask(f2, { scribeId: first.id });
    await replyToRequest(db, sb, referralId, { requestId: randomUUID(), version: 1, kind: "decline", reason: "scribe_unavailable" }, T0);
    const c = await getCase(db, f2, caseId, T0);
    expect(failedServices(c)).toEqual([]);
    const next = findScribes(await scribes(), exam, failedScribes(c))[0]!.scribe;
    expect(next.code).toBe("শ্রু-০২");
    await ask(f2, { caseId, need: undefined, scribeId: next.id });
    expect((await getCase(db, f2, caseId, T0)).attempts).toHaveLength(2);
  });
});
