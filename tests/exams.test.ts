import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { budget, checkGaps, finishOf, reviewEligibility, slack } from "@/domain/exam";
import { DAY } from "@/domain/format";
import type { Db } from "@/server/db";
import * as x from "@/server/exams";
import type { Actor } from "@/server/sessions";
import { T0, actor, freshDb } from "./helpers";

const denied = (status: number) => expect.objectContaining({ status });
let db: Db;
let c1: Actor, c2: Actor, o1: Actor, o2: Actor, family: Actor;
beforeEach(async () => {
  db = await freshDb();
  [c1, c2, o1, o2, family] = await Promise.all(["candidate1", "candidate2", "officer1", "officer2", "family1"].map((u) => actor(db, u))) as [Actor, Actor, Actor, Actor, Actor];
});
const exam = async (code: string) => (await x.listExams(db)).find((e) => e.code === code)!;
const entryFor = async (code: string, who = c1) => { const id = (await exam(code)).id; return (await x.listEntries(db, who)).find((e) => e.examId === id)!; };
const paper = async (code: string, who = c1) => (await x.timetable(db, who)).find((p) => p.code === code)!;
const change = async (code: string, extra: Partial<x.Revision>): Promise<[string, number, x.Revision]> => {
  const p = (await x.officeQueue(db, o1, T0)).papers.find((q) => q.code === code)!;
  return [p.id, p.revision, { centreId: p.centreId, room: p.room, meeting: p.meeting, reportAt: p.reportAt, startAt: p.startAt, endAt: p.endAt, source: "সংশোধনী", ...extra }];
};
const have = { registration: "have", photo: "have", disability: "have", consent: "have" } as const;

describe("notices and eligibility", () => {
  it("keeps the superseded deadline with its source", async () => {
    const e = await exam("X1"), all = await x.listNotices(db, e.id);
    expect(all.map((n) => n.revision)).toEqual([2, 1]);
    expect(e.applyBy).toBe(all[0]!.applyBy);
    expect(all[1]!.applyBy < all[0]!.applyBy && all[1]!.source !== all[0]!.source).toBe(true);
  });
  it("sends a missing criterion to the office instead of passing", async () => {
    expect(reviewEligibility(await exam("X1"), { age: 16, level: "ssc", attendance: 80 }).result).toBe("yes");
    expect(reviewEligibility(await exam("X1"), { age: 16, level: "ssc", attendance: 40 }).result).toBe("no");
    expect(reviewEligibility(await exam("X2"), { age: 14, level: "8", attendance: 99 }).result).toBe("review");
    const id = randomUUID(), examId = (await exam("X2")).id;
    await x.askOffice(db, c1, { id, examId, missing: ["উপস্থিতি"], detail: "কত লাগে?" }, T0);
    await expect(x.answerQuestion(db, o2, id, { verdict: "yes", answer: "হবে" }, T0)).rejects.toEqual(denied(404));
    await x.answerQuestion(db, o1, id, { verdict: "yes", answer: "শর্ত নেই" }, T0);
    expect((await x.myQuestions(db, c1, examId))[0]!.verdict).toBe("yes");
    expect(await x.myQuestions(db, c2, examId)).toEqual([]);
  });
});

describe("an application", () => {
  it("shows the earliest unresolved task with its owner and help", async () => {
    const list = await x.todos(db, c1, T0);
    expect(list[0]).toMatchObject({ step: "documents" });
    expect(list[0]!.owner && list[0]!.help).toBeTruthy();
    expect(list.map((t) => String(t.due))).toEqual(list.map((t) => String(t.due)).sort());
  });
  it("belongs to one candidate", async () => {
    const e = await entryFor("X1");
    for (const who of [c2, o1, family]) await expect(x.getEntry(db, who, e.id)).rejects.toEqual(denied(404));
    await expect(x.setDocuments(db, c2, e.id, have)).rejects.toEqual(denied(404));
    await expect(x.saveCard(db, c2, (await paper("P1")).id, { centre: "ক", room: "১", reportAt: T0 }, 1)).rejects.toEqual(denied(404));
    await expect(x.startEntry(db, family, e.examId, randomUUID(), T0)).rejects.toEqual(denied(404));
  });
  it("reuses preferences but never an approval", async () => {
    const id = await x.startEntry(db, c1, (await exam("X2")).id, randomUUID(), T0);
    await x.reuseEntry(db, c1, id, (await entryFor("X0")).id);
    expect((await x.getEntry(db, c1, id)).format).toBe("large");
    const asked = await x.listAdjustments(db, id);
    expect(asked.map((a) => a.kind).sort()).toEqual(["computer", "extra_time"]);
    expect(asked.every((a) => a.state === "asked" && a.minutes === null)).toBe(true);
    expect((await x.timetable(db, c1)).find((p) => p.entryId === id)!.extra).toBe(0);
  });
  it("does not start after the deadline", async () => {
    await expect(x.startEntry(db, c1, (await exam("X4")).id, randomUUID(), T0)).rejects.toEqual(denied(409));
  });
  it("a reported payment changes nothing else, and submission needs every document", async () => {
    const e = await entryFor("X1");
    await x.reportFee(db, c1, e.id, true, T0);
    expect((await x.getEntry(db, c1, e.id)).state).toBe("draft");
    await expect(x.submitEntry(db, c1, e.id, T0)).rejects.toEqual(denied(422));
    await x.setDocuments(db, c1, e.id, have);
    await x.submitEntry(db, c1, e.id, T0);
    await x.submitEntry(db, c1, e.id, T0);
    const now = await x.getEntry(db, c1, e.id);
    expect(now.state).toBe("submitted");
    await expect(x.setDocuments(db, c1, e.id, {})).rejects.toEqual(denied(409));
    await expect(x.decideEntry(db, o2, e.id, { version: now.version, state: "accepted", note: "" }, T0)).rejects.toEqual(denied(404));
    await expect(x.decideEntry(db, o1, e.id, { version: now.version - 1, state: "accepted", note: "" }, T0)).rejects.toEqual(denied(409));
    await x.decideEntry(db, o1, e.id, { version: now.version, state: "accepted", note: "ঠিক আছে" }, T0);
    expect((await x.getEntry(db, c1, e.id)).state).toBe("accepted");
  });
  it("decides each support on its own", async () => {
    const e = await entryFor("X1");
    const state = async (k: string) => (await x.listAdjustments(db, e.id)).find((a) => a.kind === k)!.state;
    expect([await state("ground_floor"), await state("written_instructions")]).toEqual(["approved", "asked"]);
    await expect(x.decideAdjustment(db, o2, e.id, { kind: "written_instructions", state: "approved", minutes: null, answer: "" }, T0)).rejects.toEqual(denied(404));
    await x.decideAdjustment(db, o1, e.id, { kind: "written_instructions", state: "declined", minutes: null, answer: "কাগজ লাগবে" }, T0);
    expect([await state("ground_floor"), await state("written_instructions")]).toEqual(["approved", "declined"]);
    await expect(x.decideAdjustment(db, o1, e.id, { kind: "written_instructions", state: "approved", minutes: null, answer: "" }, T0)).rejects.toEqual(denied(409));
  });
  it("requires current matches on every paper, even with an old manual completion flag", async () => {
    const e = await entryFor("X1");
    const done = async () => x.stepsDone({ ...e, steps: ["card"] }, [], await x.timetable(db, c1)).card;
    expect(await done()).toBe(false);
    expect(x.stepsDone({ ...e, steps: ["card"] }, [], []).card).toBe(false);
    const p = await paper("P1");
    const correct = { centre: p.centre, room: "12", reportAt: p.reportAt };
    await x.saveCard(db, c1, p.id, correct, 1);
    expect(await done()).toBe(false);
    for (const [code, room] of [["P2", "৩"], ["P3", "১২"]] as const) {
      const other = await paper(code);
      await x.saveCard(db, c1, other.id, { centre: other.centre, room, reportAt: other.reportAt }, 1);
    }
    expect(await done()).toBe(true);
    await x.saveCard(db, c1, p.id, { ...correct, room: "৯৯" }, 1);
    expect(await done()).toBe(false);
    expect((await paper("P1")).card?.differences).toEqual(["room"]);
    await x.saveCard(db, c1, p.id, correct, 1);
    await x.revisePaper(db, o1, ...await change("P1", { meeting: "পাশের গেট" }), T0);
    expect(await done()).toBe(false);
    expect((await paper("P2")).card).toMatchObject({ revision: 1, differences: [] });
    await expect(x.saveCard(db, c1, p.id, correct, 1)).rejects.toEqual(denied(409));
    await x.saveCard(db, c1, p.id, correct, 2);
    expect(await done()).toBe(true);
  });
  it("reopens an accepted candidate's card task when a previously checked paper changes", async () => {
    const p = await paper("P1", c2);
    const pending = async () => (await x.todos(db, c2, T0)).some((t) => t.href === `/entries/${p.entryId}#card`);
    expect(await pending()).toBe(true);
    await x.saveCard(db, c2, p.id, { centre: p.centre, room: "১২", reportAt: p.reportAt }, 1);
    expect(await pending()).toBe(false);
    await x.revisePaper(db, o1, ...await change("P1", { room: "১৫" }), T0);
    expect(await pending()).toBe(true);
  });
  it("keeps a different admit card beside the saved timetable", async () => {
    const p = await paper("P1");
    await x.saveCard(db, c1, p.id, { centre: p.centre, room: "১৫", reportAt: p.reportAt }, p.revision!);
    expect(await paper("P1")).toMatchObject({ place: "কক্ষ ১২", card: { room: "১৫" } });
  });
});

describe("timetable and travel", () => {
  it("T18 leaves five minutes and is 120 taka short", async () => {
    const [a, b] = [await paper("P1"), await paper("P2")];
    const leg = { fromKey: a.key, toKey: b.key, travel: 60, delay: 15, rest: 10 };
    expect(slack(finishOf(a), b.reportAt, leg)).toBe(5);
    expect(checkGaps([a, b], [leg])[0]).toMatchObject({ state: "ok", minutes: 5 });
    expect(checkGaps([{ ...a, extra: 60 }, b], [leg])[0]).toMatchObject({ state: "short", minutes: -25 });
    expect(checkGaps([a, b], [])[0]!.state).toBe("unknown");
    expect(budget({ fare: 220, helper: 220, food: 180, stay: 0 }, 500)).toMatchObject({ total: 620, short: 120, unknown: [] });
    expect(budget({ fare: 220 }, 500).unknown).toHaveLength(3);
    expect(budget({ fare: 220 }, 500).left).toBeNull();
    expect(budget({ fare: 620 }, 500)).toMatchObject({ left: null, short: 120 });
    expect(budget({ fare: 220, helper: 0, food: 0, stay: 0 }, 500).left).toBe(280);
  });
  it("adds, edits and removes one paper without touching the others", async () => {
    const before = await x.timetable(db, c1), id = randomUUID(), at = (h: number) => new Date(T0.getTime() + 8 * DAY + h * 3_600_000);
    const mine = { id, subject: "আঁকা", place: "স্কুল", reportAt: at(0), startAt: at(1), endAt: at(2), extra: 15 };
    await x.saveOwnPaper(db, c1, mine);
    await x.saveOwnPaper(db, c1, { ...mine, subject: "সংগীত" });
    await expect(x.saveOwnPaper(db, c2, mine)).rejects.toEqual(denied(404));
    await expect(x.dropOwnPaper(db, c2, id)).rejects.toEqual(denied(404));
    expect((await x.timetable(db, c1)).filter((p) => p.own)).toMatchObject([{ title: "সংগীত", extra: 15 }]);
    await x.dropOwnPaper(db, c1, id);
    const p3 = await paper("P3");
    await x.removePaper(db, c1, p3.id);
    expect((await x.timetable(db, c1)).map((p) => [p.code, p.extra])).toEqual(before.filter((p) => p.code !== "P3").map((p) => [p.code, p.extra]));
    const [back] = await x.addablePapers(db, c1);
    await x.addPaper(db, c1, back!.entryId, back!.id);
    expect((await x.timetable(db, c1)).map((p) => [p.code, p.extra])).toEqual(before.map((p) => [p.code, p.extra]));
  });
  it("compares two routes without removing an exam", async () => {
    const [a, b] = [await paper("P1"), await paper("P2")], n = (await x.timetable(db, c1)).length;
    const leg = (label: string, travel: number) => ({ id: randomUUID(), fromKey: a.key, toKey: b.key, label, travel, delay: 15, rest: 10, costs: {}, funds: null });
    const bus = leg("বাস", 90), van = leg("ভ্যান", 60);
    await x.saveJourney(db, c1, bus, T0); await x.saveJourney(db, c1, van, T0);
    await expect(x.saveJourney(db, c2, leg("চুরি", 1), T0)).rejects.toEqual(denied(404));
    await expect(x.chooseJourney(db, c2, van.id)).rejects.toEqual(denied(404));
    await x.chooseJourney(db, c1, van.id);
    expect((await x.listJourneys(db, c1)).map((j) => [j.label, j.chosen]).sort()).toEqual([["বাস", false], ["ভ্যান", true]].sort());
    expect(await x.listJourneys(db, c2)).toEqual([]);
    expect(await x.timetable(db, c1)).toHaveLength(n);
  });
  it("hides lodging that was not reviewed or has expired", async () => {
    expect((await x.travelOptions(db, T0)).filter((t) => t.kind === "lodging")).toHaveLength(1);
    expect(await x.travelOptions(db, new Date(T0.getTime() + 90 * DAY))).toEqual([]);
  });
});

describe("a corrected notice", () => {
  it("rechecks the next journey, keeps approved minutes and leaves other papers alone", async () => {
    const [a, b, c] = [await paper("P1"), await paper("P2"), await paper("P3")];
    await x.saveJourney(db, c1, { id: randomUUID(), fromKey: a.key, toKey: b.key, label: "ভ্যান", travel: 60, delay: 15, rest: 10, costs: {}, funds: null }, T0);
    const move = (d: Date) => new Date(d.getTime() + 30 * 60_000);
    const args = await change("P1", { room: "১৫", startAt: move(a.startAt), endAt: move(a.endAt) });
    await expect(x.revisePaper(db, o2, ...args, T0)).rejects.toEqual(denied(404));
    await expect(x.revisePaper(db, c1, ...args, T0)).rejects.toEqual(denied(404));
    await x.revisePaper(db, o1, ...args, T0);
    await expect(x.revisePaper(db, o1, ...args, T0)).rejects.toEqual(denied(409));
    const now = await x.timetable(db, c1), legs = await x.listJourneys(db, c1);
    expect(now.find((p) => p.code === "P1")).toMatchObject({ place: "কক্ষ ১৫", extra: 30, revision: 2, seen: 1 });
    expect(checkGaps(now.filter((p) => p.code !== "P0"), legs)[0]).toMatchObject({ state: "short", minutes: -25 });
    expect(now.find((p) => p.code === "P3")).toEqual(c);
    expect((await x.paperHistory(db, a.paperId!)).map((v) => v.room)).toEqual(["১৫", "১২"]);
    await x.markSeen(db, c1, a.id);
    expect((await paper("P1")).seen).toBe(2);
  });
  it("refuses a correction that changes nothing", async () => {
    await expect(x.revisePaper(db, o1, ...await change("P1", {}), T0)).rejects.toEqual(denied(422));
    expect((await paper("P1")).revision).toBe(1);
  });
});
