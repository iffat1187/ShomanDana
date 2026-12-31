import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { answer } from "@/domain/guide";
import { hideSmall } from "@/domain/gaps";
import { startRate } from "@/domain/impact";
import { totalFor, type CostLine } from "@/domain/plan";
import { DAY } from "@/domain/format";
import { getService, listServices } from "@/server/catalogue";
import type { Db } from "@/server/db";
import { replyToRequest, sendRequest } from "@/server/requests";
import { resetDemo, seedIfEmpty } from "@/server/seed";
import { readSession, startSession, type Actor } from "@/server/sessions";
import { DEMO_PASSWORD } from "@/domain/demo";
import * as s from "@/server/support";
import { T0, actor, freshDb, sendInput, serviceId } from "./helpers";

const later = (ms: number) => new Date(T0.getTime() + ms);
const denied = (status: number) => expect.objectContaining({ status });
let db: Db;
let f1: Actor, f2: Actor, worker: Actor, verifier: Actor, z1: Actor, z2: Actor, admin: Actor, staffA: Actor;
beforeEach(async () => {
  db = await freshDb();
  [f1, f2, worker, verifier, z1, z2, admin, staffA] = await Promise.all(["family1", "family2", "worker", "verifier", "safety1", "safety2", "admin", "school-a"].map((u) => actor(db, u))) as [Actor, Actor, Actor, Actor, Actor, Actor, Actor, Actor];
});
const open = async () => (await sendRequest(db, f1, await sendInput(db, "A1"), T0)).caseId;

describe("a worker helps only where a family allowed it", () => {
  it("T15 finds D1 without a phone, but cannot send a request", async () => {
    expect((await listServices(db, "reentry")).map((x) => x.code)).toEqual(["D1"]);
    await expect(sendRequest(db, worker, await sendInput(db, "D1"), T0)).rejects.toThrow();
  });
  it("opens with permission, and closes when it ends or is taken back", async () => {
    const id = await open();
    const note = () => ({ id: randomUUID(), kind: "called" as const, note: "" });
    await expect(s.addFollowup(db, worker, id, note(), T0)).rejects.toEqual(denied(404));
    await expect(s.allowWorker(db, f2, id, randomUUID(), T0)).rejects.toEqual(denied(404));
    await expect(s.allowWorker(db, worker, id, randomUUID(), T0)).rejects.toEqual(denied(404));
    await s.allowWorker(db, f1, id, randomUUID(), T0);
    const seen = (await s.listWork(db, worker, T0)).find((w) => w.caseId === id)!;
    expect(seen).toMatchObject({ ageBand: "৬–১০ বছর", state: "waiting" });
    expect(JSON.stringify(seen)).not.toMatch(/স্কুল ক|budget|500/);
    await s.addFollowup(db, worker, id, note(), T0);
    expect((await s.caseHelp(db, f1, id, T0)).notes).toHaveLength(1);
    await expect(s.addFollowup(db, worker, id, note(), later(15 * DAY))).rejects.toEqual(denied(404));
    await s.stopWorker(db, f1, id, later(DAY));
    expect((await s.listWork(db, worker, later(DAY))).some((w) => w.caseId === id)).toBe(false);
    await expect(s.addFollowup(db, worker, id, note(), later(DAY))).rejects.toEqual(denied(404));
  });
});

describe("corrections and evidence", () => {
  it("keeps the public price, and only an unaffiliated verifier decides", async () => {
    const b1 = await serviceId(db, "B1"), before = (await getService(db, b1))!.feeBdt;
    await s.reportCorrection(db, f1, { id: randomUUID(), serviceId: b1, field: "fee", detail: "৫০০ টাকা" }, later(1));
    await expect(s.openCorrections(db, staffA)).rejects.toEqual(denied(404));
    const all = await s.openCorrections(db, verifier);
    const mine = all.find((k) => k.detail === "৫০০ টাকা")!;
    await s.decideCorrection(db, verifier, mine.id, { state: "confirmed", answer: "রসিদ দেখা হয়েছে" }, later(2));
    expect((await getService(db, b1))!.feeBdt).toBe(before);
    expect(await s.doubtedFields(db, b1)).toEqual(["fee"]);
    await expect(s.decideCorrection(db, verifier, mine.id, { state: "rejected", answer: "x" }, later(3))).rejects.toEqual(denied(409));
    const own = all.find((k) => k.title.includes("সাধারণ ক্লাস"))!;
    await expect(s.decideCorrection(db, verifier, own.id, { state: "confirmed", answer: "x" }, later(3))).rejects.toEqual(denied(403));
    expect(await s.myCorrections(db, f1, b1)).toHaveLength(1);
  });
  it("a suspended service stops new requests, and own-branch evidence is refused", async () => {
    const review = { id: randomUUID(), status: "suspended" as const, days: 1, note: "x" };
    await expect(s.reviewEvidence(db, verifier, await serviceId(db, "A1"), review, T0)).rejects.toEqual(denied(403));
    await s.reviewEvidence(db, verifier, await serviceId(db, "B1"), review, T0);
    await expect(sendRequest(db, f1, await sendInput(db, "B1"), later(1))).rejects.toEqual(denied(422));
    await expect(s.setCapacity(db, staffA, await serviceId(db, "B1"), "open", T0)).rejects.toEqual(denied(404));
  });
});

describe("private safety reports", () => {
  it("reach one officer, and nobody else", async () => {
    const id = randomUUID();
    await s.reportIncident(db, f1, { id, kind: "unsafe", detail: "পরীক্ষা", urgent: true }, T0);
    expect((await s.assignedIncidents(db, z1))[0]).toMatchObject({ id, urgent: true });
    expect(await s.assignedIncidents(db, z2)).toEqual([]);
    for (const a of [admin, staffA, worker, verifier]) await expect(s.assignedIncidents(db, a)).rejects.toEqual(denied(404));
    const act = { id: randomUUID(), note: "পরিবারের সঙ্গে কথা হয়েছে", state: "resolved" as const };
    await expect(s.actOnIncident(db, z2, id, act, T0)).rejects.toEqual(denied(404));
    await s.actOnIncident(db, z1, id, act, T0);
    await s.actOnIncident(db, z1, id, act, T0);
    expect((await s.assignedIncidents(db, z1)).find((i) => i.id === id)!.actions).toHaveLength(1);
    expect(JSON.stringify(await s.myIncidents(db, f1))).not.toContain("কথা হয়েছে");
    expect((await s.myIncidents(db, f1))[0]!.state).toBe("resolved");
  });
});

describe("the family's plan", () => {
  const line = (over: Partial<CostLine>): CostLine => ({ label: "x", kind: "cost", amount: 100, period: "month", confirmed: true, ...over });
  it("counts only confirmed support and names missing prices", () => {
    const t = totalFor([line({ amount: 600 }), line({ label: "ওষুধ", amount: null }), line({ kind: "support", amount: 200 }), line({ kind: "support", amount: 300, confirmed: false }), line({ amount: 999, period: "once" })], "month");
    expect(t).toEqual({ cost: 600, support: 200, needed: 400, pending: 300, unknown: ["ওষুধ"] });
    expect(totalFor([line({ kind: "support", amount: 50 })], "month").needed).toBe(0);
  });
  it("keeps goals apart and private", async () => {
    const caseId = await open(), a = randomUUID(), b = randomUUID(), t = randomUUID();
    await s.addGoal(db, f1, { id: a, title: "স্কুল", kind: "education", caseId }, T0);
    await s.addGoal(db, f1, { id: b, title: "থেরাপি", kind: "therapy" }, later(1));
    await s.addTask(db, f1, b, { id: t, title: "সময় নেওয়া", owner: "worker", dueOn: "2027-01-20" });
    await expect(s.setTask(db, f2, t, true, T0)).rejects.toEqual(denied(404));
    await expect(s.addCost(db, f2, a, { id: randomUUID(), ...line({}) })).rejects.toEqual(denied(404));
    await expect(s.addGoal(db, f2, { id: randomUUID(), title: "x", kind: "education", caseId }, T0)).rejects.toEqual(denied(404));
    await expect(s.dropPlanItem(db, f2, "goal", a)).rejects.toEqual(denied(404));
    await s.setTask(db, f1, t, true, T0);
    const goals = await s.listGoals(db, f1, T0);
    expect(goals.map((g) => [g.title, g.caseState, g.tasks.filter((x) => x.done).length])).toEqual([["স্কুল", "waiting", 0], ["থেরাপি", null, 1]]);
    expect((await s.listGoals(db, f2, T0)).some((g) => g.id === a)).toBe(false);
  });
});

describe("questions and materials", () => {
  it("answers only from checked facts", async () => {
    const all = await listServices(db);
    const ask = (q: string) => answer(q, all, T0);
    expect(ask("ছবি দিয়ে পড়ায় এমন স্কুল").facts.map((f) => f.title)).toHaveLength(2);
    expect(ask("ছবি দিয়ে পড়ায় এমন স্কুল").facts[0]!.checked).toBeTruthy();
    expect(ask("ছেলে কাজ করে, আবার স্কুলে যেতে চায়").facts.map((f) => f.title)).toEqual(["নমনীয় সময়ে আবার পড়া শুরু"]);
    expect(ask("পরীক্ষার শ্রুতিলেখক কোথায় পাব?").facts.map((f) => f.title)).toEqual(["পরীক্ষার শ্রুতিলেখক সহায়তা"]);
    const therapy = ask("যোগাযোগের থেরাপি কোথায়?");
    expect(therapy.withheld.map((w) => w.title)).toContain("যোগাযোগে সহায়তা");
    expect(therapy).toMatchObject({ type: "handoff", facts: [] });
    expect(ask("speech therapy")).toEqual(therapy);
    expect(ask("চলাচলের থেরাপি").facts.map((f) => f.title)).toEqual(["চলাচলে সহায়তা"]);
    expect(ask("থেরাপি").facts).toHaveLength(1);
    const current = all.map((s) => s.check ? { ...s, check: { ...s.check, validUntil: "2030-01-01" } } : s);
    expect(answer("যোগাযোগের থেরাপি কোথায়?", current, T0).facts.map((f) => f.title)).toEqual(["যোগাযোগে সহায়তা"]);
    expect(ask("কোন ওষুধ দেব?")).toMatchObject({ type: "handoff", facts: [] });
    expect(ask("আজ আবহাওয়া কেমন?")).toMatchObject({ type: "handoff", facts: [] });
    expect(ask("স্কুলে শিক্ষক মারে").type).toBe("urgent");
  });
  it("opens only reviewed materials with permission", async () => {
    expect((await s.listResources(db, undefined, T0)).map((r) => r.format)).toEqual(["easy", "picture", "braille", "audio"]);
    expect(await s.listResources(db, undefined, later(400 * DAY))).toEqual([]);
    expect(await s.heldBackResources(db, T0)).toBe(2);
  });
});

describe("oversight", () => {
  it("T20 the rate needs mature cases, then shows 40%", async () => {
    expect(startRate([{ openedAt: T0, startedAt: null }], T0).percent).toBeNull();
    const rows = await db.query<{ openedAt: Date; startedAt: Date | null }>(`select opened_at as "openedAt", started_at as "startedAt" from cases`);
    expect(startRate(rows, T0)).toEqual({ mature: 10, started: 4, percent: 40 });
  });
  it("counts a second attempt once and hides small groups", async () => {
    const at = async () => (await s.serviceGaps(db, admin)).find((g) => g.kind === "education")!.cases;
    const before = await at();
    const first = await sendRequest(db, f1, await sendInput(db, "A1"), T0);
    await replyToRequest(db, staffA, first.referralId, { requestId: randomUUID(), version: 1, kind: "decline", reason: "full" }, later(1));
    await sendRequest(db, f1, await sendInput(db, "B1", { caseId: first.caseId }), later(2));
    expect(await at()).toBe(before + 1);
    const { shown, hidden } = hideSmall(await s.serviceGaps(db, admin));
    expect(shown.every((g) => g.cases >= 5)).toBe(true);
    expect(hidden).toBeGreaterThan(0);
    await expect(s.serviceGaps(db, f1)).rejects.toEqual(denied(404));
  });
  it("an admin switches others off, never their own role", async () => {
    const { token } = (await startSession(db, "worker", DEMO_PASSWORD, T0))!;
    await expect(s.setAccount(db, admin, admin.id, false, randomUUID(), T0)).rejects.toEqual(denied(403));
    await expect(s.setAccount(db, staffA, worker.id, false, randomUUID(), T0)).rejects.toEqual(denied(404));
    await s.setAccount(db, admin, worker.id, false, randomUUID(), T0);
    expect(await readSession(db, token, T0)).toBeNull();
    expect(await startSession(db, "worker", DEMO_PASSWORD, T0)).toBeNull();
    expect(await startSession(db, "history", "none", T0)).toBeNull();
    await resetDemo(db, T0);
    expect(await startSession(db, "worker", DEMO_PASSWORD, T0)).not.toBeNull();
  });
  it("updates older sample data without clearing a family's request", async () => {
    const id = await open();
    await db.query("update demo_state set version = 1");
    expect(await seedIfEmpty(db, T0)).toBe(true);
    expect(await seedIfEmpty(db, T0)).toBe(false);
    expect(await db.query("select 1 from cases where id = $1", [id])).toHaveLength(1);
  });
});
