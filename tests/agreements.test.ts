import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { compare, officialValues, type Values } from "@/domain/agreement";
import { DAY } from "@/domain/format";
import * as g from "@/server/agreements";
import type { Db } from "@/server/db";
import * as x from "@/server/exams";
import * as s from "@/server/scribes";
import type { Actor } from "@/server/sessions";
import { T0, actor, freshDb } from "./helpers";

const denied = (status: number) => expect.objectContaining({ status });
let db: Db;
let c1: Actor, c2: Actor, r2: Actor, r3: Actor, o1: Actor, o2: Actor;
let entry: string, booking: string, id: string, right: Values;
const paper = async () => (await x.officeQueue(db, o1, T0)).papers.find((p) => p.subject === "বাংলা" && p.id === paperId)!;
let paperId: string;
beforeEach(async () => {
  db = await freshDb();
  [c1, c2, r2, r3, o1, o2] = await Promise.all(["candidate1", "candidate2", "scribe2", "scribe3", "officer1", "officer2"].map((u) => actor(db, u))) as [Actor, Actor, Actor, Actor, Actor, Actor];
  entry = (await x.listEntries(db, c1)).find((e) => e.state === "draft")!.id;
  const scribe = (await s.getProfile(db, r2, T0)).id;
  await s.nominate(db, c1, entry, { primaryId: scribe, standbyId: null, officeHelp: false }, T0);
  const desk = (await s.scribeDesk(db, o1, T0)).find((c) => c.entryId === entry && c.title === "বাংলা")!;
  paperId = desk.paperId;
  booking = randomUUID();
  await s.invite(db, o1, { id: booking, entryPaperId: desk.entryPaperId, scribeId: scribe, role: "primary" }, T0);
  id = randomUUID();
  await expect(g.openAgreement(db, o1, booking, id, T0)).rejects.toEqual(denied(409));
  await s.answerInvite(db, r2, booking, { version: 1, yes: true, note: "" }, T0);
  const b = (await s.bookings(db, "b.id = $1", [booking]))[0]!;
  await s.decideBooking(db, o1, booking, { version: b.version, revision: b.revision, state: "approved", note: "", checked: false }, T0);
  await g.openAgreement(db, o1, booking, id, T0);
  const p = await paper();
  right = officialValues({ startAt: p.startAt, centre: p.centre, room: p.room, meeting: p.meeting });
});
const send = (who: Actor, values: Partial<Values>, round = 1, at = T0) => g.sendAnswers(db, who, id, { round, values }, at);
const see = (who: Actor, at = T0) => g.getAgreement(db, who, id, at);
const agree = async () => { await send(c1, right); await send(r2, right); await g.confirmAgreement(db, c1, id, T0); await g.confirmAgreement(db, r2, id, T0); };

describe("T17 two people, one notice", () => {
  it("opens only for the two approved people and their officer", async () => {
    for (const who of [c2, r3, o1]) await expect(see(who)).rejects.toEqual(denied(404));
    await expect(g.openAgreement(db, o2, booking, randomUUID(), T0)).rejects.toEqual(denied(404));
    await expect(g.openAgreement(db, o1, booking, randomUUID(), T0)).rejects.toEqual(denied(409));
    expect(await g.officeAgreements(db, o2, T0)).toEqual([]);
  });
  it("tells the other person only that an answer exists", async () => {
    await send(c1, { ...right, room: "গোপন-৯৯", start: "14:00" });
    const seen = await see(r2);
    expect(seen).toMatchObject({ otherSent: true, sent: false, closed: null, mine: null });
    expect(JSON.stringify(seen)).not.toMatch(/গোপন-৯৯|14:00/);
    expect(JSON.stringify(await g.officeAgreements(db, o1, T0))).not.toContain("গোপন-৯৯");
    expect(seen.room + seen.meeting + seen.centre).toBe("");
    await expect(send(c1, right)).rejects.toEqual(denied(409));
  });
  it("catches a shared mistake and reopens only that field", async () => {
    await send(c1, { ...right, start: "14:00" });
    await send(r2, { ...right, start: "14:00" });
    const v = await see(c1);
    expect(v).toMatchObject({ state: "answering", round: 2, openFields: ["start"] });
    expect(v.closed!.find((r) => r.field === "start")).toMatchObject({ one: "14:00", two: "14:00", office: "10:00", state: "mismatch" });
    await expect(send(c1, right, 1)).rejects.toEqual(denied(409));
    await send(c1, { start: "10:00", room: "অন্য কক্ষ" }, 2);
    await send(r2, { start: "10:00" }, 2);
    expect((await see(r2)).state).toBe("confirming");
    expect((await see(c1)).mine!.room).toBe(right.room);
  });
  it("needs two people to confirm, not two clicks", async () => {
    await expect(g.confirmAgreement(db, c1, id, T0)).rejects.toEqual(denied(409));
    await send(c1, right); await send(r2, right);
    await g.confirmAgreement(db, c1, id, T0); await g.confirmAgreement(db, c1, id, T0);
    expect(await see(r2)).toMatchObject({ state: "confirming", confirmed: false, otherConfirmed: true });
    await g.confirmAgreement(db, r2, id, T0);
    expect(await see(c1)).toMatchObject({ state: "done", live: true });
  });
  it("stops counting when the room changes, and keeps the old words on the old copy", async () => {
    await agree();
    const p = await paper();
    await x.revisePaper(db, o1, p.id, p.revision, { centreId: p.centreId, room: "১৫", meeting: p.meeting, reportAt: p.reportAt, startAt: p.startAt, endAt: p.endAt, source: "সংশোধনী" }, T0);
    expect(await see(c1)).toMatchObject({ live: false, state: "ended", endReason: "changed", room: right.room });
    await expect(g.confirmAgreement(db, c1, id, T0)).rejects.toEqual(denied(409));
  });
  it("stops counting when the scribe leaves", async () => {
    await agree();
    const b = (await s.bookings(db, "b.id = $1", [booking]))[0]!;
    await s.withdraw(db, r2, booking, { version: b.version, note: "" }, T0);
    expect(await see(c1)).toMatchObject({ live: false, endReason: "person" });
  });
  it("never passes a missing office value by itself", async () => {
    await db.query("update paper_versions set meeting_point = '' where paper_id = $1", [paperId]);
    await send(c1, right); await send(r2, right);
    expect((await see(c1)).state).toBe("review");
    await expect(g.confirmAgreement(db, c1, id, T0)).rejects.toEqual(denied(409));
  });
  it("closes at the deadline and when someone leaves, and can be opened again", async () => {
    const late = new Date(T0.getTime() + 5 * DAY + 1);
    expect((await see(c1, late)).live).toBe(false);
    await expect(send(c1, right, 1, late)).rejects.toEqual(denied(409));
    await g.leaveAgreement(db, r2, id, T0);
    expect(await see(c1)).toMatchObject({ live: false, endReason: "left" });
    await g.openAgreement(db, o1, booking, randomUUID(), T0);
    expect(await g.myAgreements(db, r2, T0)).toHaveLength(2);
  });
  it("accepts two simultaneous answers once each", async () => {
    await Promise.allSettled([send(c1, right), send(r2, right), send(c1, right)]);
    expect((await see(c1)).state).toBe("confirming");
  });
});

it("ignores digit style and spacing, and lists missing fields", async () => {
  const office = { date: "2027-01-07", start: "10:00", centre: "উত্তর", room: "১২", meeting: "মূল গেট" };
  expect(compare(office, { ...office, room: "12" }, { ...office, room: "কক্ষ ১২" }).every((r) => r.state === "ok")).toBe(true);
  await expect(send(c1, { ...right, room: " " })).rejects.toMatchObject({ status: 422, fields: { room: "কক্ষ দিন" } });
});
