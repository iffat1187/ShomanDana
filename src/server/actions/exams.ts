"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import type { Role } from "@/domain/demo";
import { ADJUSTMENTS, COST_LINES, DOCUMENTS, FORMATS, reviewEligibility, type Costs, type DocumentKey, type Finding } from "@/domain/exam";
import { dhakaDay } from "@/domain/format";
import { LANGUAGES, STUDENT_LEVELS, keysOf } from "@/domain/options";
import { actionActor } from "../auth";
import { getDb, type Db } from "../db";
import { Refusal, notFound } from "../errors";
import { Reader, attempt } from "../form";
import * as exams from "../exams";
import type { Actor } from "../sessions";

function change(role: Role, data: FormData, work: (db: Db, actor: Actor, r: Reader, now: Date) => Promise<string>): Promise<FormState> {
  return attempt(async () => {
    const actor = await actionActor(role);
    const message = await work(await getDb(), actor, new Reader(data), new Date());
    revalidatePath("/", "layout");
    return message;
  });
}
const mine = (data: FormData, work: Parameters<typeof change>[2]) => change("candidate", data, work);
const office = (data: FormData, work: Parameters<typeof change>[2]) => change("officer", data, work);

export type EligibilityResult = { result?: "yes" | "no" | "review"; findings?: Finding[]; fields?: Record<string, string> };

/** Public check. The answers are not stored. */
export async function checkEligibility(examId: string, data: FormData): Promise<EligibilityResult> {
  const r = new Reader(data);
  const answers = { age: r.whole("age", 5, 60, "বয়স লিখুন"), level: r.one("level", STUDENT_LEVELS, "শ্রেণি বেছে নিন"), attendance: r.whole("attendance", 0, 100, "উপস্থিতি ০ থেকে ১০০-এর মধ্যে লিখুন") };
  try { r.check(); } catch (e) { if (e instanceof Refusal) return { fields: e.fields }; throw e; }
  const exam = await exams.getExam(await getDb(), new Reader(form({ examId })).id("examId"));
  if (!exam) throw notFound();
  return reviewEligibility(exam, answers);
}
function form(values: Record<string, string>) { const d = new FormData(); for (const [k, v] of Object.entries(values)) d.set(k, v); return d; }

export const askOffice = async (_: FormState, data: FormData) => mine(data, async (db, actor, r, now) => {
  const detail = r.text("detail", "কী জানতে চান লিখুন");
  const missing = r.note("missing", 200).split("|").filter(Boolean);
  r.check();
  await exams.askOffice(db, actor, { id: r.requestId(), examId: r.id("examId"), missing, detail }, now);
  return "পরীক্ষা অফিসে প্রশ্ন গেছে। উত্তর এই পেজেই আসবে।";
});

export const start = async (_: FormState, data: FormData): Promise<FormState> => attempt(async () => {
  const actor = await actionActor("candidate");
  const r = new Reader(data);
  redirect(`/entries/${await exams.startEntry(await getDb(), actor, r.id("examId"), r.requestId(), new Date())}`);
});

export const choices = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => {
  const language = r.one("language", LANGUAGES, "ভাষা বেছে নিন"), format = r.one("format", FORMATS, "প্রশ্নের ধরন বেছে নিন");
  r.check();
  await exams.saveChoices(db, actor, r.id("entryId"), { language, format });
  return "পছন্দ রাখা হয়েছে।";
});

export const reuse = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => {
  await exams.reuseEntry(db, actor, r.id("entryId"), r.id("fromId"));
  return "আগের পছন্দ আনা হয়েছে। সুবিধাগুলোর অনুমোদন এবার নতুন করে লাগবে।";
});

export const step = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => {
  const key = r.one("step", { notice: 1, card: 1 }, "পেজটি নতুন করে খুলুন");
  r.check();
  await exams.setStep(db, actor, r.id("entryId"), key, r.on("done"));
  return "";
});

export const documents = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => {
  const docs: Partial<Record<DocumentKey, "have" | "missing">> = {};
  for (const k of keysOf(DOCUMENTS)) docs[k] = r.maybe(k, { have: 1, missing: 1 });
  await exams.setDocuments(db, actor, r.id("entryId"), docs);
  return "তালিকা রাখা হয়েছে।";
});

export const fee = async (_: FormState, data: FormData) => mine(data, async (db, actor, r, now) => {
  await exams.reportFee(db, actor, r.id("entryId"), r.on("paid"), now);
  return r.on("paid") ? "লিখে রাখা হলো। এতে আবেদন জমা হয় না।" : "";
});

export const submit = async (_: FormState, data: FormData) => mine(data, async (db, actor, r, now) => {
  await exams.submitEntry(db, actor, r.id("entryId"), now);
  return "আবেদন পরীক্ষা অফিসে গেছে।";
});

export const ask = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => {
  const kind = r.one("kind", ADJUSTMENTS, "সুবিধা বেছে নিন");
  r.check();
  if (r.on("drop")) await exams.dropAdjustment(db, actor, r.id("entryId"), kind);
  else await exams.askAdjustment(db, actor, r.id("entryId"), kind);
  return "";
});

export const addPaper = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => {
  const [paperId, entryId] = r.text("paper", "একটি বিষয় বেছে নিন").split(":");
  r.check();
  const ids = new Reader(form({ paperId: paperId ?? "", entryId: entryId ?? "" }));
  await exams.addPaper(db, actor, ids.id("entryId"), ids.id("paperId"));
  return "সময়সূচিতে যোগ হয়েছে।";
});

export const removePaper = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => {
  if (r.on("own")) await exams.dropOwnPaper(db, actor, r.id("id")); else await exams.removePaper(db, actor, r.id("id"));
  return "সময়সূচি থেকে সরানো হয়েছে।";
});

export const ownPaper = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => {
  const p = {
    id: r.optionalId("id") ?? r.requestId(), subject: r.text("subject", "বিষয়ের নাম লিখুন", 80), place: r.text("place", "কেন্দ্রের নাম লিখুন", 120),
    reportAt: r.time("reportAt", "পৌঁছানোর সময় দিন"), startAt: r.time("startAt", "শুরুর সময় দিন"), endAt: r.time("endAt", "শেষের সময় দিন"),
    extra: r.maybeWhole("extra", "মিনিট শুধু সংখ্যায় লিখুন") ?? 0,
  };
  if (p.extra > 240) r.fail("extra", "২৪০ মিনিটের বেশি দেওয়া যায় না");
  r.check();
  await exams.saveOwnPaper(db, actor, p);
  return "সময়সূচিতে রাখা হয়েছে।";
});

export const seen = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => { await exams.markSeen(db, actor, r.id("id")); return ""; });

export const card = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => {
  const c = { centre: r.text("centre", "প্রবেশপত্রের কেন্দ্র লিখুন", 120), room: r.text("room", "প্রবেশপত্রের কক্ষ লিখুন", 40), reportAt: r.time("reportAt", "প্রবেশপত্রের সময় দিন") };
  r.check();
  await exams.saveCard(db, actor, r.id("id"), c);
  return "মিলিয়ে দেখা হয়েছে।";
});

export const journey = async (_: FormState, data: FormData) => mine(data, async (db, actor, r, now) => {
  const minutes = (name: string) => r.whole(name, 0, 1440, "মিনিট শুধু সংখ্যায় লিখুন");
  const pair = r.text("pair", "কোন দুটি পরীক্ষার মাঝে তা বেছে নিন").split("|");
  const costs: Costs = Object.fromEntries(keysOf(COST_LINES).map((k) => [k, r.maybeWhole(k, "টাকার অঙ্ক শুধু সংখ্যায় লিখুন")]));
  const j = { id: r.requestId(), fromKey: pair[0] ?? "", toKey: pair[1] ?? "", label: r.text("label", "পথের একটি নাম দিন", 80), travel: minutes("travel"), delay: minutes("delay"), rest: minutes("rest"), costs, funds: r.maybeWhole("funds", "টাকার অঙ্ক শুধু সংখ্যায় লিখুন") };
  r.check();
  await exams.saveJourney(db, actor, j, now);
  return "পথটি রাখা হয়েছে। সময়সূচিতে এর হিসাব দেখা যাবে।";
});
export const pickJourney = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => { await exams.chooseJourney(db, actor, r.id("id")); return ""; });
export const dropJourney = async (_: FormState, data: FormData) => mine(data, async (db, actor, r) => { await exams.dropJourney(db, actor, r.id("id")); return ""; });

export const decideAdjustment = async (_: FormState, data: FormData) => office(data, async (db, actor, r, now) => {
  const kind = r.one("kind", ADJUSTMENTS, "সুবিধা বেছে নিন"), state = r.one("state", { approved: 1, declined: 1 }, "সিদ্ধান্ত বেছে নিন");
  const minutes = kind === "extra_time" && state === "approved" ? r.whole("minutes", 1, 240, "১ থেকে ২৪০ মিনিট দিন") : null;
  const answer = state === "declined" ? r.text("answer", "কেন নয় তা লিখুন") : r.note("answer");
  r.check();
  await exams.decideAdjustment(db, actor, r.id("entryId"), { kind, state, minutes, answer }, now);
  return "";
});

export const decideEntry = async (_: FormState, data: FormData) => office(data, async (db, actor, r) => {
  const state = r.one("state", { accepted: 1, returned: 1 }, "সিদ্ধান্ত বেছে নিন");
  const note = state === "returned" ? r.text("note", "কী ঠিক করতে হবে লিখুন") : r.note("note");
  const version = r.whole("version", 1, 9999, "পেজটি নতুন করে খুলুন");
  r.check();
  await exams.decideEntry(db, actor, r.id("entryId"), { version, state, note });
  return "";
});

export const answerQuestion = async (_: FormState, data: FormData) => office(data, async (db, actor, r, now) => {
  const verdict = r.one("verdict", { yes: 1, no: 1 }, "উত্তর বেছে নিন"), answer = r.text("answer", "কারণ লিখুন");
  r.check();
  await exams.answerQuestion(db, actor, r.id("id"), { verdict, answer }, now);
  return "";
});

export const revise = async (_: FormState, data: FormData) => office(data, async (db, actor, r, now) => {
  const v = {
    centreId: r.id("centreId"), room: r.text("room", "কক্ষ লিখুন", 40), meeting: r.text("meeting", "দেখা করার জায়গা লিখুন", 120),
    reportAt: r.time("reportAt", "পৌঁছানোর সময় দিন"), startAt: r.time("startAt", "শুরুর সময় দিন"), endAt: r.time("endAt", "শেষের সময় দিন"), source: r.text("source", "সংশোধনীর নম্বর বা উৎস লিখুন", 160),
  };
  const version = r.whole("version", 1, 9999, "পেজটি নতুন করে খুলুন");
  if (v.startAt && dhakaDay(v.startAt) < dhakaDay(now)) r.fail("startAt", "আজ বা পরের একটি তারিখ দিন");
  r.check();
  await exams.revisePaper(db, actor, r.id("paperId"), version, v, now);
  return "নতুন সংস্করণ প্রকাশ হয়েছে। পরীক্ষার্থীরা বদলটি দেখবে।";
});
