import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { ARRIVAL_TEXT, readRoutine, readiness, safeCounts } from "@/domain/day";
import { DAY, addDays, dhakaDay } from "@/domain/format";
import * as a from "@/server/after";
import * as d from "@/server/day";
import type { Db } from "@/server/db";
import * as x from "@/server/exams";
import type { Actor } from "@/server/sessions";
import { countUnread, listUpdates, markRead } from "@/server/updates";
import { T0, actor, freshDb } from "./helpers";

const denied = (status: number) => expect.objectContaining({ status });
let db: Db;
let c1: Actor, c2: Actor, c3: Actor, r1: Actor, r2: Actor, r3: Actor, o1: Actor, o2: Actor, north: Actor, south: Actor;
let entry: string, paper: string;
beforeEach(async () => {
  db = await freshDb();
  [c1, c2, c3, r1, r2, r3, o1, o2, north, south] = await Promise.all(["candidate1", "candidate2", "candidate3", "scribe1", "scribe2", "scribe3", "officer1", "officer2", "centre-n", "centre-s"].map((u) => actor(db, u))) as [Actor, Actor, Actor, Actor, Actor, Actor, Actor, Actor, Actor, Actor];
  entry = (await x.listEntries(db, c3))[0]!.id;
  paper = (await d.entryDay(db, c3, entry))[0]!.key;
});
const desk = async () => (await d.centreDesk(db, north, T0)).today;
const nadia = async () => (await desk()).find((r) => r.key === paper)!;
const arrive = (bookingId: string | null, who = north, at = T0) => d.checkIn(db, who, { id: randomUUID(), entryPaperId: paper, bookingId }, at);

describe("readiness", () => {
  const all = { accepted: true, seen: true, asked: true, pendingSupports: 0, primary: "approved" as const, standby: true, agreed: true, note: "seen" as const };
  it("names what is missing and who owns it", () => {
    expect(readiness(all)).toEqual({ state: "ready", missing: [], advice: [] });
    expect(readiness({ ...all, asked: false }).state).toBe("none");
    expect(readiness({ ...all, primary: null }).state).toBe("nobody");
    const risk = readiness({ ...all, primary: "waiting", note: "old" });
    expect(risk.state).toBe("risk");
    expect(risk.missing.map((m) => m.owner)).toEqual(["শ্রুতিলেখক ও পরীক্ষা অফিস", "পরীক্ষা অফিস"]);
  });
  it("is ready for today's sample without claiming arrival", async () => {
    expect((await d.entryDay(db, c3, entry))[0]).toMatchObject({ state: "ready", advice: expect.arrayContaining(["কেন্দ্র এখনো নোটিশ দেখেনি"]) });
    expect((await nadia()).candidateAt).toBeNull();
    await expect(d.entryDay(db, c1, entry)).resolves.toEqual([]);
  });
  it("turns the centre's note old when the office changes something", async () => {
    await db.query("update adjustments set minutes = 40 where entry_id = $1 and kind = 'extra_time'", [entry]);
    expect((await d.officeWeek(db, o1, T0)).find((p) => p.key === paper)!.missing[0]!.text).toContain("পুরোনো");
    await expect(d.sendNote(db, o2, paper, T0)).rejects.toEqual(denied(404));
    await d.sendNote(db, o1, paper, T0);
    expect((await nadia()).note!.content[0]).toContain("৪০");
    await expect(d.seeNote(db, south, paper, T0)).rejects.toEqual(denied(404));
    await d.seeNote(db, north, paper, T0);
    expect((await d.entryDay(db, c3, entry))[0]!.state).toBe("ready");
  });
  it("lists only the officer's own week, unfinished work first", async () => {
    const week = await d.officeWeek(db, o1, T0);
    expect(week[0]!.missing.some((m) => m.office)).toBe(true);
    expect(week.every((p) => p.reportAt.getTime() < T0.getTime() + 8 * DAY)).toBe(true);
    expect((await d.officeWeek(db, o2, T0)).some((p) => p.key === paper)).toBe(false);
  });
});

describe("the centre desk", () => {
  it("shows missing help first, for one centre, without names or private notes", async () => {
    await d.askHelp(db, c3, { id: randomUUID(), entryId: entry, kind: "absent", note: "গোপন কারণ" }, T0);
    const rows = await desk();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ key: paper, helpMissing: true, reported: true });
    expect(JSON.stringify(rows)).not.toMatch(/গোপন কারণ|নাদিয়া/);
    expect((await d.centreDesk(db, south, T0)).today).toEqual([]);
    await expect(d.centreDesk(db, o1, T0)).rejects.toEqual(denied(404));
  });
  it("records arrival once, on the day, at the right centre, and separately from help", async () => {
    const duty = (await nadia()).people[0]!.id;
    await expect(arrive(duty, south)).rejects.toEqual(denied(404));
    await expect(arrive(duty, north, new Date(T0.getTime() - DAY))).rejects.toEqual(denied(409));
    await expect(arrive(randomUUID())).rejects.toEqual(denied(409));
    await d.centreReport(db, north, paper, randomUUID(), T0);
    await Promise.all([arrive(duty), arrive(duty)]);
    const row = await nadia();
    expect(row.arrivals).toHaveLength(1);
    expect(row).toMatchObject({ helpMissing: false, reported: true });
    await d.undoCheckIn(db, north, row.arrivals[0]!.id, T0);
    expect((await nadia()).helpMissing).toBe(true);
    expect((await db.query("select 1 from checkins where entry_paper_id = $1", [paper]))).toHaveLength(1);
  });
  it("sends the sample arrival note only with consent, and says nothing else", async () => {
    const notes = async () => (await listUpdates(db, c3)).filter((u) => u.body.includes("নমুনা বার্তা"));
    await arrive(null);
    expect(await notes()).toEqual([]);
    await d.undoCheckIn(db, north, (await nadia()).arrivals[0]!.id, T0);
    await d.setArrivalConsent(db, c3, "guardian", T0);
    await arrive(null);
    const [n] = await notes();
    expect(n!.body).toContain(ARRIVAL_TEXT);
    expect(n!.body).not.toMatch(/কেন্দ্র|কক্ষ|মিনিট|শ্রুতিলেখক/);
  });
});

describe("help", () => {
  const ask = (note = "", kind: "route" | "missed" = "route") => d.askHelp(db, c3, { id: randomUUID(), entryId: entry, kind, note }, T0);
  it("keeps one open case however often it is pressed", async () => {
    const made = await Promise.all([ask("এক"), ask("দুই"), ask("তিন")]);
    expect(made.filter(Boolean)).toHaveLength(1);
    const [c] = await d.myHelp(db, c3);
    expect(c!.times).toBe(3);
    await expect(d.askHelp(db, c1, { id: randomUUID(), entryId: entry, kind: "other", note: "" }, T0)).rejects.toEqual(denied(404));
    await expect(d.answerHelp(db, o2, c!.id, { answer: "না", nextAt: new Date(T0.getTime() + DAY), close: false }, T0)).rejects.toEqual(denied(404));
    await d.answerHelp(db, o1, c!.id, { answer: "গেটে একজন থাকবেন", nextAt: new Date(T0.getTime() + DAY), close: true }, T0);
    expect(await ask()).toBe(true);
    expect(await d.myHelp(db, c3)).toHaveLength(2);
  });
  it("gives a missed-support complaint to another officer", async () => {
    await ask("লেখক আসেননি", "missed");
    expect(await d.officeHelp(db, o1)).toEqual([]);
    expect((await d.officeHelp(db, o2))[0]).toMatchObject({ kind: "missed", nextAt: new Date(T0.getTime() + 7 * DAY) });
  });
});

describe("updates", () => {
  it("each has its own read state, for its own person", async () => {
    await d.askHelp(db, c3, { id: randomUUID(), entryId: entry, kind: "route", note: "" }, T0);
    await d.askHelp(db, c3, { id: randomUUID(), entryId: entry, kind: "other", note: "" }, T0);
    const [first] = await listUpdates(db, o1);
    await expect(markRead(db, o2, first!.id, T0)).rejects.toEqual(denied(404));
    await markRead(db, o1, first!.id, T0);
    expect(await countUnread(db, o1)).toBe(1);
    await markRead(db, o1, null, T0);
    expect(await countUnread(db, o1)).toBe(0);
  });
});

describe("after the exam", () => {
  it("keeps a self-written result private and separate from the authority", async () => {
    const [row] = await a.finishedExams(db, c1, T0);
    expect(row).toMatchObject({ outcome: null, extra: 30, resultOn: addDays(dhakaDay(T0), -3) });
    await a.saveResult(db, c1, row!.entryId, { outcome: "passed", note: "ভালো হয়েছে" }, T0);
    await expect(a.saveResult(db, c2, row!.entryId, { outcome: "again", note: "" }, T0)).rejects.toEqual(denied(404));
    await expect(a.finishedExams(db, o1, T0)).rejects.toEqual(denied(404));
    expect((await a.finishedExams(db, c1, T0))[0]!.outcome).toBe("passed");
    await a.addNext(db, c1, { id: randomUUID(), kind: "interview", title: "কলেজে সাক্ষাৎকার", due: addDays(dhakaDay(T0), 9) }, T0);
    await expect(a.addNext(db, c1, { id: randomUUID(), kind: "again", title: "x", due: "2020-01-01" }, T0)).rejects.toEqual(denied(422));
    expect((await a.finishedExams(db, c1, T0))[0]).toMatchObject({ outcome: "passed", extra: 30 });
    const [s] = await a.nextSteps(db, c1);
    await expect(a.finishNext(db, c2, s!.id, false, T0)).rejects.toEqual(denied(404));
  });
  it("gives credit only for attendance a centre recorded", async () => {
    expect(await d.serviceRecord(db, r1, T0)).toEqual({ served: [], unproven: 1 });
    expect((await d.serviceRecord(db, r2, T0)).served).toHaveLength(1);
    expect((await d.serviceRecord(db, r3, T0)).served).toHaveLength(1);
  });
  it("counts asked, covered and attended apart, and hides small groups", async () => {
    const { shown, hidden } = await d.shortage(db, o1);
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatchObject({ asked: 7, covered: 4, attended: 3 });
    expect(hidden).toBe(true);
    const g = (n: number) => ({ shift: "s", language: String(n), asked: n, covered: 0, attended: 0 });
    expect(safeCounts([g(3), g(4)])).toEqual({ shown: [expect.objectContaining({ asked: 7 })], hidden: false });
    expect(safeCounts([g(6), g(2)])).toEqual({ shown: [g(6)], hidden: true });
  });
});

describe("a pasted routine", () => {
  it("becomes drafts and leaves gaps empty", () => {
    expect(readRoutine("ভূগোল, ১২/০১/২০২৭, সকাল ১০টা থেকে ১টা, উত্তর কেন্দ্র\n\nইতিহাস ১৪ জানুয়ারি ২০২৭ দুপুর ২:০০ - ৪:৩০")).toEqual([
      { subject: "ভূগোল", day: "2027-01-12", start: "10:00", end: "13:00", place: "উত্তর কেন্দ্র" },
      { subject: "ইতিহাস", day: "2027-01-14", start: "14:00", end: "16:30", place: "" },
    ]);
    expect(readRoutine("গণিত, ৩১/০২/২০২৭")[0]).toMatchObject({ subject: "গণিত", day: "", start: "", end: "" });
  });
});
