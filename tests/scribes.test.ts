import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { DAY } from "@/domain/format";
import { allocate, clash } from "@/domain/pairing";
import { listScribes } from "@/server/catalogue";
import type { Db } from "@/server/db";
import * as x from "@/server/exams";
import * as s from "@/server/scribes";
import type { Actor } from "@/server/sessions";
import { T0, actor, freshDb } from "./helpers";

const denied = (status: number) => expect.objectContaining({ status });
let db: Db;
let c1: Actor, c2: Actor, r1: Actor, r2: Actor, r3: Actor, o1: Actor, o2: Actor, verifier: Actor;
let entry: string, id1: string, id2: string, id3: string;
beforeEach(async () => {
  db = await freshDb();
  [c1, c2, r1, r2, r3, o1, o2, verifier] = await Promise.all(["candidate1", "candidate2", "scribe1", "scribe2", "scribe3", "officer1", "officer2", "verifier"].map((u) => actor(db, u))) as [Actor, Actor, Actor, Actor, Actor, Actor, Actor, Actor];
  entry = (await x.listEntries(db, c1)).find((e) => e.state === "draft")!.id;
  [id1, id2, id3] = await Promise.all([r1, r2, r3].map(async (r) => (await s.getProfile(db, r, T0)).id)) as [string, string, string];
  await s.nominate(db, c1, entry, { primaryId: id2, standbyId: id3, officeHelp: false }, T0);
});
const desk = async (title: string) => (await s.scribeDesk(db, o1, T0)).find((c) => c.entryId === entry && c.title === title)!;
const invite = async (title: string, scribeId: string, role: "primary" | "standby" = "primary") => { const id = randomUUID(); await s.invite(db, o1, { id, entryPaperId: (await desk(title)).entryPaperId, scribeId, role }, T0); return id; };
const get = async (id: string) => (await s.bookings(db, "b.id = $1", [id]))[0]!;
const accept = async (who: Actor, id: string) => s.answerInvite(db, who, id, { version: (await get(id)).version, yes: true, note: "" }, T0);
const rule = async (id: string, extra: Partial<s.Ruling> = {}, who = o1) => { const b = await get(id); await s.decideBooking(db, who, id, { version: b.version, revision: b.revision, state: "approved", note: "", checked: false, ...extra }, T0); };
const approved = async (who: Actor, title: string, scribeId: string, role: "primary" | "standby" = "primary") => { const id = await invite(title, scribeId, role); await accept(who, id); await rule(id); return id; };

describe("nominations", () => {
  it("keeps two different people, or asks the office", async () => {
    await expect(s.nominate(db, c1, entry, { primaryId: id2, standbyId: id2, officeHelp: false }, T0)).rejects.toEqual(denied(422));
    await expect(s.nominate(db, c1, entry, { primaryId: null, standbyId: null, officeHelp: false }, T0)).rejects.toEqual(denied(422));
    await expect(s.nominate(db, c2, entry, { primaryId: id2, standbyId: null, officeHelp: false }, T0)).rejects.toEqual(denied(404));
    await s.nominate(db, c1, entry, { primaryId: null, standbyId: null, officeHelp: true }, T0);
  });
});

describe("what others can see of a scribe", () => {
  it("shows skills and hides evidence and the reason for being busy", async () => {
    const seen = JSON.stringify([await s.scribeDesk(db, o1, T0), await s.pairing(db, c1, entry, T0)]);
    expect(seen).toContain("dictation");
    expect(seen).not.toMatch(/প্রত্যয়নপত্র|হাসপাতাল|কথা দেওয়া/);
    expect((await s.scribeDay(db, r2, T0)).blocks[0]!.reason).toContain("হাসপাতাল");
    await expect(s.evidenceQueue(db, o1)).rejects.toEqual(denied(404));
    expect((await s.evidenceQueue(db, verifier)).map((e) => e.id)).toEqual([id1]);
  });
  it("asks for a new check when the class changes", async () => {
    const p = await s.getProfile(db, r2, T0);
    await s.saveProfile(db, r2, { ...p, level: "7", evidenceNote: p.evidenceNote }, T0);
    expect((await s.getProfile(db, r2, T0)).evidence).toBe("waiting");
    await s.decideEvidence(db, verifier, id2, true, T0);
    expect((await s.getProfile(db, r2, T0)).evidence).toBe("verified");
    expect((await s.getProfile(db, r2, new Date(T0.getTime() + 200 * DAY))).evidence).toBe("missing");
  });
});

describe("time and fair sharing", () => {
  const at = (h: number, m = 0) => new Date(T0.getTime() + h * 3_600_000 + m * 60_000);
  it("uses half-open time, and travel only between centres", () => {
    expect(clash({ from: at(1), to: at(2) }, { from: at(2), to: at(3) }, 60)).toBeNull();
    expect(clash({ from: at(1), to: at(2, 1) }, { from: at(2), to: at(3) }, 0)).toBe("overlap");
    expect(clash({ from: at(1), to: at(2), centre: "N" }, { from: at(2, 30), to: at(3), centre: "S" }, 60)).toBe("travel");
    expect(clash({ from: at(1), to: at(2), centre: "N" }, { from: at(2, 30), to: at(3), centre: "N" }, 60)).toBeNull();
  });
  it("fills every primary before any standby", () => {
    const plan = allocate([{ id: "X", options: ["flex", "only-x"] }, { id: "Y", options: ["flex"] }]);
    expect(plan.get("Y")).toEqual({ primary: "flex" });
    expect(plan.get("X")).toEqual({ primary: "only-x" });
    expect(allocate([{ id: "X", options: ["a", "b"] }]).get("X")).toEqual({ primary: "a", standby: "b" });
    expect(allocate([{ id: "X", options: [] }]).get("X")).toEqual({});
  });
  it("plans two candidates on one paper together and sends that plan", async () => {
    const cases = (await s.scribeDesk(db, o1, T0)).filter((c) => c.title === "বাংলা");
    expect(cases).toHaveLength(2);
    expect(cases.find((c) => c.entryId === entry)!.plan).toEqual({ primary: id3 });
    expect(cases.find((c) => c.entryId !== entry)!.plan).toEqual({ primary: id2 });
    expect(await s.invitePlan(db, o1, cases[0]!.paperId, randomUUID, T0)).toBe(2);
    await expect(s.invitePlan(db, o1, cases[0]!.paperId, randomUUID, T0)).rejects.toEqual(denied(409));
  });
});

describe("T16 invitation, answer and approval", () => {
  it("blocks the scribe whose duty overlaps the extra time", async () => {
    const m = (await desk("বাংলা")).suggestions.find((c) => c.scribe.id === id1)!.match;
    expect(m.blocks).toEqual(["এই সময়ে ব্যস্ত"]);
    await expect(invite("বাংলা", id1)).rejects.toEqual(denied(409));
    await db.query("update adjustments set minutes = 20 where entry_id = $1 and kind = 'extra_time'", [entry]);
    expect((await desk("বাংলা")).suggestions.find((c) => c.scribe.id === id1)!.match.blocks).toEqual([]);
  });
  it("yes stays pending until the right officer decides on this version", async () => {
    const p1 = await invite("বাংলা", id2), p3 = await invite("গণিত", id2);
    await expect(accept(r3, p1)).rejects.toEqual(denied(404));
    await accept(r2, p1);
    expect([(await get(p1)).state, (await get(p3)).state]).toEqual(["accepted", "invited"]);
    await expect(rule(p1, {}, o2)).rejects.toEqual(denied(404));
    await expect(rule(p1, { revision: 9 })).rejects.toEqual(denied(409));
    await expect(rule(p1, { state: "refused" })).rejects.toEqual(denied(422));
    await rule(p1);
    expect((await get(p1))).toMatchObject({ state: "approved", rule: expect.stringContaining("২০২৫") });
    expect((await s.bookingHistory(db, o1)).filter((h) => h.bookingId === p1 || h.bookingId === p3).map((h) => h.event)).toEqual(["invited", "invited", "accepted", "approved"]);
    await expect(s.bookingHistory(db, o2)).resolves.toEqual([]);
  });
  it("accepting twice at once cannot fill the same time", async () => {
    const other = (await s.scribeDesk(db, o1, T0)).find((c) => c.title === "বাংলা" && c.entryId !== entry)!;
    const a = await invite("বাংলা", id2), b = randomUUID();
    await s.invite(db, o1, { id: b, entryPaperId: other.entryPaperId, scribeId: id2, role: "primary" }, T0);
    const done = await Promise.allSettled([accept(r2, a), accept(r2, b)]);
    expect(done.filter((d) => d.status === "fulfilled")).toHaveLength(1);
  });
  it("sends unknown rules and unchecked evidence to a person", async () => {
    await db.query("update exams set scribe_rule = null where code = 'X1'");
    const id = await invite("বাংলা", id2);
    await accept(r2, id);
    await expect(rule(id)).rejects.toEqual(denied(422));
    await rule(id, { checked: true, note: "কর্তৃপক্ষের চিঠি দেখা হয়েছে" });
    expect((await get(id)).rule).toContain("প্রকাশ হয়নি");
  });
  it("a corrected time needs a new answer, and other papers keep theirs", async () => {
    const p1 = await approved(r2, "বাংলা", id2), p3 = await approved(r2, "গণিত", id2);
    const paper = (await x.officeQueue(db, o1, T0)).papers.find((p) => p.code === "P1")!;
    await x.revisePaper(db, o1, paper.id, 1, { ...paper, room: "১৫", source: "সংশোধনী" }, T0);
    expect([(await get(p1)).state, (await get(p3)).state]).toEqual(["invited", "approved"]);
  });
  it("shares one calendar with requests sent through a school", async () => {
    const id = await invite("বাংলা", id2);
    await accept(r2, id);
    const [b] = await db.query<{ id: string }>("select id from branches where code = 'B'");
    expect((await listScribes(db, b!.id)).find((c) => c.id === id2)!.takenOn).toContain("2027-01-11");
  });
});

describe("T19 leaving, handover and gaps", () => {
  it("frees one duty, opens a gap and activates nobody by itself", async () => {
    const p1 = await approved(r2, "বাংলা", id2), p3 = await approved(r2, "গণিত", id2);
    const back = await invite("বাংলা", id3, "standby");
    await accept(r3, back);
    await s.withdraw(db, r2, p1, { version: (await get(p1)).version, note: "অসুস্থ" }, T0);
    expect([(await get(p1)).state, (await get(p3)).state, (await get(back)).role]).toEqual(["withdrawn", "approved", "standby"]);
    const gap = (await s.pairing(db, c1, entry, T0)).gaps;
    expect(gap).toHaveLength(1);
    expect(gap[0]).toMatchObject({ officer: "পরীক্ষা কর্মকর্তা ১", nextUpdateAt: new Date(T0.getTime() + DAY) });
    expect((await x.getEntry(db, c1, entry)).state).toBe("draft");
    // Not approved yet, so it cannot take over.
    await expect(s.askHandover(db, o1, back, T0)).rejects.toEqual(denied(409));
    await rule(back);
    await s.askHandover(db, o1, back, T0);
    expect(await s.answerHandover(db, r3, back, true, T0)).toBe(false);
    expect((await get(back)).role).toBe("standby");
    await expect(s.answerHandover(db, c2, back, true, T0)).rejects.toEqual(denied(404));
    expect(await s.answerHandover(db, c1, back, true, T0)).toBe(true);
    expect((await get(back)).role).toBe("primary");
    expect((await s.pairing(db, c1, entry, T0)).gaps).toEqual([]);
  });
  it("keeps the gap open until someone is approved", async () => {
    const paperId = (await desk("ইংরেজি")).entryPaperId;
    const next = new Date(T0.getTime() + 2 * DAY);
    await expect(s.noteGap(db, o2, paperId, { note: "খুঁজছি", nextUpdateAt: next }, T0)).rejects.toEqual(denied(404));
    await expect(s.noteGap(db, o1, paperId, { note: "খুঁজছি", nextUpdateAt: T0 }, T0)).rejects.toEqual(denied(422));
    await s.noteGap(db, o1, paperId, { note: "খুঁজছি", nextUpdateAt: next }, T0);
    const id = await invite("ইংরেজি", id3);
    await accept(r3, id);
    expect((await s.pairing(db, c1, entry, T0)).gaps[0]!.nextUpdateAt).toEqual(next);
    await rule(id);
    expect((await s.pairing(db, c1, entry, T0)).gaps).toEqual([]);
  });
});

describe("practice and a private change", () => {
  it("never tells the scribe that the candidate asked", async () => {
    const id = await approved(r2, "বাংলা", id2);
    await s.planMeeting(db, o1, id, { at: new Date(T0.getTime() + 2 * DAY), place: "স্কুল খ", supervisor: "শিক্ষক", exercise: "table" }, T0);
    expect(await s.myMeetings(db, r2, T0)).toHaveLength(1);
    await expect(s.meetingDone(db, c1, id, T0)).rejects.toEqual(denied(409));
    await expect(s.askChange(db, r2, id, { id: randomUUID(), reason: "x" }, T0)).rejects.toEqual(denied(404));
    await s.askChange(db, c1, id, { id: randomUUID(), reason: "কথা বুঝতে কষ্ট হয়" }, T0);
    expect(JSON.stringify(await s.scribeDay(db, r2, T0))).not.toContain("কষ্ট");
    expect((await desk("বাংলা")).changes[0]!.reason).toContain("কষ্ট");
    await s.endBooking(db, o1, id, T0);
    const told = await db.query<{ body: string }>("select body from updates where profile_id = $1", [r2.id]);
    expect(told.map((t) => t.body).join()).not.toMatch(/কষ্ট|পরীক্ষার্থী .*চেয়ে/);
    expect((await desk("বাংলা")).gap).not.toBeNull();
  });
});
