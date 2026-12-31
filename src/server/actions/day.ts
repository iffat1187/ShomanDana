"use server";
import type { FormState } from "@/components/form";
import { HELP, NEXT, OUTCOMES, RECIPIENTS } from "@/domain/day";
import * as after from "../after";
import { change } from "../change";
import * as day from "../day";
import { markRead } from "../updates";

type Form = FormState;

export const read = async (_: Form, data: FormData) => change(["family", "candidate", "scribe", "officer", "centre"], data, async (db, actor, r, now) => {
  const id = r.on("all") ? null : String(r.whole("id", 1, Number.MAX_SAFE_INTEGER, "পেজটি নতুন করে খুলুন"));
  r.check();
  await markRead(db, actor, id, now);
  return "";
});
export const arrival = async (_: Form, data: FormData) => change("candidate", data, async (db, actor, r, now) => {
  const to = r.one("recipient", { ...RECIPIENTS, no: 1 }, "কাকে জানানো যাবে বেছে নিন");
  r.check();
  await day.setArrivalConsent(db, actor, to === "no" ? null : to, now);
  return to === "no" ? "কাউকে জানানো হবে না।" : "আপনার পছন্দ রাখা হয়েছে। যেকোনো সময় বদলাতে পারবেন।";
});

export const help = async (_: Form, data: FormData) => change("candidate", data, async (db, actor, r, now) => {
  const h = { kind: r.one("kind", HELP, "কী নিয়ে সাহায্য চান বেছে নিন"), note: r.note("note", 300) };
  r.check();
  const fresh = await day.askHelp(db, actor, { ...h, id: r.requestId(), entryId: r.id("entryId") }, now);
  return fresh ? "একজন কর্মকর্তার কাছে গেছে। পরের খবর কখন, নিচে দেখুন।" : "এ নিয়ে একটি অনুরোধ আগেই খোলা আছে। নতুন কথা সেটিতে যোগ হয়েছে।";
});
export const helpDone = async (_: Form, data: FormData) => change("candidate", data, async (db, actor, r, now) => { await day.closeHelp(db, actor, r.id("id"), now); return ""; });
export const helpAnswer = async (_: Form, data: FormData) => change("officer", data, async (db, actor, r, now) => {
  const close = r.on("close");
  const a = { answer: r.text("answer", "উত্তর লিখুন", 400), close, nextAt: close ? now : r.time("nextAt", "পরের খবর কখন দেবেন জানান") };
  r.check();
  await day.answerHelp(db, actor, r.id("id"), a, now);
  return close ? "" : "উত্তর পাঠানো হয়েছে।";
});

export const sendNote = async (_: Form, data: FormData) => change("officer", data, async (db, actor, r, now) => { await day.sendNote(db, actor, r.id("id"), now); return ""; });
export const seeNote = async (_: Form, data: FormData) => change("centre", data, async (db, actor, r, now) => { await day.seeNote(db, actor, r.id("id"), now); return ""; });
export const checkIn = async (_: Form, data: FormData) => change("centre", data, async (db, actor, r, now) => {
  if (!r.on("confirm")) r.fail("confirm", "আগে কাগজের সঙ্গে মানুষটিকে মিলিয়ে নিন");
  r.check();
  await day.checkIn(db, actor, { id: r.requestId(), entryPaperId: r.id("paperId"), bookingId: r.optionalId("bookingId") ?? null }, now);
  return "";
});
export const undoCheckIn = async (_: Form, data: FormData) => change("centre", data, async (db, actor, r, now) => { await day.undoCheckIn(db, actor, r.id("id"), now); return ""; });
export const centreReport = async (_: Form, data: FormData) => change("centre", data, async (db, actor, r, now) => { await day.centreReport(db, actor, r.id("paperId"), r.requestId(), now); return ""; });

export const result = async (_: Form, data: FormData) => change("candidate", data, async (db, actor, r, now) => {
  if (r.on("drop")) { await after.saveResult(db, actor, r.id("entryId"), null, now); return "মুছে ফেলা হয়েছে।"; }
  const v = { outcome: r.one("outcome", OUTCOMES, "ফল বেছে নিন"), note: r.note("note", 200) };
  r.check();
  await after.saveResult(db, actor, r.id("entryId"), v, now);
  return "শুধু আপনার জন্য রাখা হয়েছে।";
});
export const next = async (_: Form, data: FormData) => change("candidate", data, async (db, actor, r, now) => {
  const s = { kind: r.one("kind", NEXT, "কী ধরনের কাজ বেছে নিন"), title: r.text("title", "কী করবেন লিখুন", 120), due: r.day("due", "দিন বেছে নিন") };
  r.check();
  await after.addNext(db, actor, { ...s, id: r.requestId() }, now);
  return "পরের ধাপে রাখা হয়েছে।";
});
export const nextDone = async (_: Form, data: FormData) => change("candidate", data, async (db, actor, r, now) => { await after.finishNext(db, actor, r.id("id"), r.on("drop"), now); return ""; });
