"use server";
import { randomUUID } from "node:crypto";
import type { FormState } from "@/components/form";
import { LANGUAGES, SCRIBE_LEVELS } from "@/domain/options";
import { EXERCISES, PAIR_ROLES, SKILLS } from "@/domain/pairing";
import { toBangla } from "@/domain/format";
import { change } from "../change";
import * as pairs from "../scribes";

type Form = FormState;
const version = (r: { whole(n: string, a: number, b: number, m: string): number }, name = "version") => r.whole(name, 1, 9999, "পেজটি নতুন করে খুলুন");

export const saveProfile = async (_: Form, data: FormData) => change("scribe", data, async (db, actor, r, now) => {
  const languages = r.many("languages", LANGUAGES);
  if (!languages.length) r.fail("languages", "অন্তত একটি ভাষা বেছে নিন");
  const p = {
    level: r.one("level", SCRIBE_LEVELS, "শ্রেণি বেছে নিন"), languages, subjects: r.text("subjects", "কোন বিষয় লিখতে পারেন লিখুন", 120), skills: r.many("skills", SKILLS),
    travel: r.whole("travel", 0, 600, "০ থেকে ৬০০ মিনিট দিন"), active: r.on("active"), evidenceNote: r.note("evidence", 160),
  };
  r.check();
  await pairs.saveProfile(db, actor, p, now);
  return "প্রোফাইল রাখা হয়েছে।";
});

export const addBlock = async (_: Form, data: FormData) => change("scribe", data, async (db, actor, r, now) => {
  const b = { id: r.requestId(), startAt: r.time("startAt", "শুরুর সময় দিন"), endAt: r.time("endAt", "শেষের সময় দিন"), reason: r.note("reason", 120) };
  r.check();
  const hit = await pairs.addBlock(db, actor, b, now);
  return hit ? `রাখা হয়েছে। এই সময়ে আপনার ${toBangla(hit)}টি দায়িত্ব আছে, না পারলে সেটি ছেড়ে দিন।` : "রাখা হয়েছে। এই সময়ে আমন্ত্রণ আসবে না।";
});
export const dropBlock = async (_: Form, data: FormData) => change("scribe", data, async (db, actor, r, now) => { await pairs.dropBlock(db, actor, r.id("id"), now); return ""; });

export const answer = async (_: Form, data: FormData) => change("scribe", data, async (db, actor, r, now) => {
  const yes = r.one("answer", { yes: 1, no: 1 }, "পারবেন কি না বেছে নিন") === "yes";
  const a = { version: version(r), yes, note: r.note("note", 200) };
  r.check();
  await pairs.answerInvite(db, actor, r.id("id"), a, now);
  return "";
});
export const withdraw = async (_: Form, data: FormData) => change("scribe", data, async (db, actor, r, now) => {
  if (!r.on("confirm")) r.fail("confirm", "শুধু এই দায়িত্ব ছাড়ছেন, তা নিশ্চিত করুন");
  const a = { version: version(r), note: r.note("note", 200) };
  r.check();
  await pairs.withdraw(db, actor, r.id("id"), a, now);
  return "";
});

export const nominate = async (_: Form, data: FormData) => change("candidate", data, async (db, actor, r, now) => {
  await pairs.nominate(db, actor, r.id("entryId"), { primaryId: r.optionalId("primaryId") ?? null, standbyId: r.optionalId("standbyId") ?? null, officeHelp: r.on("officeHelp") }, now);
  return "অফিসে জানানো হয়েছে। অফিস প্রতিটি বিষয়ের জন্য আমন্ত্রণ পাঠাবে।";
});
export const askChange = async (_: Form, data: FormData) => change("candidate", data, async (db, actor, r, now) => {
  const reason = r.text("reason", "কেন বদলাতে চান লিখুন");
  r.check();
  await pairs.askChange(db, actor, r.id("id"), { id: r.requestId(), reason }, now);
  return "শুধু অফিস জানল।";
});
export const meetingDone = async (_: Form, data: FormData) => change("candidate", data, async (db, actor, r, now) => { await pairs.meetingDone(db, actor, r.id("id"), now); return ""; });
export const handover = async (_: Form, data: FormData) => change(["candidate", "scribe"], data, async (db, actor, r, now) => {
  const yes = r.one("answer", { yes: 1, no: 1 }, "রাজি কি না বেছে নিন") === "yes";
  r.check();
  return await pairs.answerHandover(db, actor, r.id("id"), yes, now) ? "দুজনেই রাজি। বিকল্প এখন প্রধান।" : "উত্তর রাখা হয়েছে।";
});

export const invite = async (_: Form, data: FormData) => change("officer", data, async (db, actor, r, now) => {
  const role = r.one("role", PAIR_ROLES, "প্রধান না বিকল্প বেছে নিন");
  r.check();
  await pairs.invite(db, actor, { id: r.requestId(), entryPaperId: r.id("entryPaperId"), scribeId: r.id("scribeId"), role }, now);
  return "";
});
export const invitePlan = async (_: Form, data: FormData) => change("officer", data, async (db, actor, r, now) =>
  `${toBangla(await pairs.invitePlan(db, actor, r.id("paperId"), randomUUID, now))}টি আমন্ত্রণ গেছে।`);
export const decide = async (_: Form, data: FormData) => change("officer", data, async (db, actor, r, now) => {
  const d = { version: version(r), revision: version(r, "revision"), state: r.one("state", { approved: 1, returned: 1, refused: 1 }, "সিদ্ধান্ত বেছে নিন"), note: r.note("note"), checked: r.on("checked") };
  r.check();
  await pairs.decideBooking(db, actor, r.id("id"), d, now);
  return "";
});
export const end = async (_: Form, data: FormData) => change("officer", data, async (db, actor, r, now) => {
  if (!r.on("confirm")) r.fail("confirm", "জুটি শেষ করা নিশ্চিত করুন");
  r.check();
  await pairs.endBooking(db, actor, r.id("id"), now);
  return "";
});
export const meeting = async (_: Form, data: FormData) => change("officer", data, async (db, actor, r, now) => {
  const m = { at: r.time("at", "সময় দিন"), place: r.text("place", "জায়গা লিখুন", 120), supervisor: r.text("supervisor", "কে তত্ত্বাবধান করবেন লিখুন", 120), exercise: r.one("exercise", EXERCISES, "অনুশীলন বেছে নিন") };
  r.check();
  await pairs.planMeeting(db, actor, r.id("id"), m, now);
  return "";
});
export const startHandover = async (_: Form, data: FormData) => change("officer", data, async (db, actor, r, now) => { await pairs.askHandover(db, actor, r.id("id"), now); return ""; });
export const gap = async (_: Form, data: FormData) => change("officer", data, async (db, actor, r, now) => {
  const g = { note: r.text("note", "কী করা হচ্ছে লিখুন"), nextUpdateAt: r.time("nextUpdateAt", "পরের খবরের সময় দিন") };
  r.check();
  await pairs.noteGap(db, actor, r.id("entryPaperId"), g, now);
  return "পরীক্ষার্থী এটি দেখবে।";
});
export const evidence = async (_: Form, data: FormData) => change("verifier", data, async (db, actor, r, now) => {
  const ok = r.one("result", { ok: 1, no: 1 }, "ফল বেছে নিন") === "ok";
  r.check();
  await pairs.decideEvidence(db, actor, r.id("id"), ok, now);
  return "";
});
