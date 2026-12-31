"use server";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/form";
import { answer, type Answer } from "@/domain/guide";
import { dhakaDay } from "@/domain/format";
import { CAPACITIES, CORRECTION_FIELDS, FOLLOWUPS, INCIDENTS, KINDS, PERIODS, TASK_OWNERS } from "@/domain/options";
import type { Role } from "@/domain/demo";
import { actionActor } from "../auth";
import { listServices } from "../catalogue";
import { getDb } from "../db";
import { Reader, attempt } from "../form";
import type { Db } from "../db";
import type { Actor } from "../sessions";
import * as support from "../support";

/** Checks the role, runs one change and refreshes the pages that show it. */
function change(role: Role, data: FormData, work: (db: Db, actor: Actor, r: Reader, now: Date) => Promise<string>): Promise<FormState> {
  return attempt(async () => {
    const actor = await actionActor(role);
    const message = await work(await getDb(), actor, new Reader(data), new Date());
    revalidatePath("/", "layout");
    return message;
  });
}

/** Public questions. Nothing typed here is stored, logged or sent to an AI model. */
export async function askGuide(question: string): Promise<Answer> {
  return answer(String(question).slice(0, 300), await listServices(await getDb()), new Date());
}

export const allow = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r, now) => {
  if (!r.on("confirm")) r.fail("confirm", "অনুমতি দিতে ঘরে টিক দিন");
  r.check();
  await support.allowWorker(db, actor, r.id("caseId"), r.requestId(), now);
  return "সমাজকর্মী এখন এই অনুরোধে সাহায্য করতে পারবেন।";
});

export const disallow = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r, now) => {
  await support.stopWorker(db, actor, r.id("caseId"), now);
  return "সমাজকর্মী আর এই অনুরোধ খুলতে পারবেন না।";
});

export const followUp = async (_: FormState, data: FormData) => change("worker", data, async (db, actor, r, now) => {
  const kind = r.one("kind", FOLLOWUPS, "কী করেছেন তা বেছে নিন");
  const note = r.note("note");
  r.check();
  await support.addFollowup(db, actor, r.id("caseId"), { id: r.requestId(), kind, note }, now);
  return "রাখা হয়েছে। পরিবারও এটি দেখতে পাবে।";
});

export const correct = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r, now) => {
  const field = r.one("field", CORRECTION_FIELDS, "কোন তথ্য ভুল তা বেছে নিন");
  const detail = r.text("detail", "ঠিক তথ্যটি লিখুন");
  r.check();
  await support.reportCorrection(db, actor, { id: r.requestId(), serviceId: r.id("serviceId"), field, detail }, now);
  return "যাচাইকারীর কাছে পৌঁছেছে। পেজের তথ্য এখনই বদলাবে না।";
});

export const decide = async (_: FormState, data: FormData) => change("verifier", data, async (db, actor, r, now) => {
  const state = r.one("state", { confirmed: 1, rejected: 1 }, "সিদ্ধান্ত বেছে নিন");
  const answerText = r.text("answer", "কী দেখে সিদ্ধান্ত নিলেন লিখুন");
  r.check();
  await support.decideCorrection(db, actor, r.id("id"), { state, answer: answerText }, now);
  return "সিদ্ধান্ত রাখা হয়েছে।";
});

export const evidence = async (_: FormState, data: FormData) => change("verifier", data, async (db, actor, r, now) => {
  const status = r.one("status", { verified: 1, suspended: 1 }, "ফল বেছে নিন");
  const note = r.text("note", "কী দেখেছেন লিখুন");
  const days = status === "verified" ? r.whole("days", 1, 365, "মেয়াদ ১ থেকে ৩৬৫ দিনের মধ্যে দিন") : 1;
  r.check();
  await support.reviewEvidence(db, actor, r.id("serviceId"), { id: r.requestId(), status, days, note }, now);
  return status === "verified" ? "প্রমাণ নবায়ন হয়েছে।" : "সেবাটিতে নতুন অনুরোধ বন্ধ হয়েছে।";
});

export const capacity = async (_: FormState, data: FormData) => change("staff", data, async (db, actor, r, now) => {
  const value = r.one("capacity", CAPACITIES, "আসনের অবস্থা বেছে নিন");
  r.check();
  await support.setCapacity(db, actor, r.id("serviceId"), value, now);
  return "আসনের তথ্য আজকের তারিখে হালনাগাদ হয়েছে।";
});

export const complain = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r, now) => {
  const kind = r.one("kind", INCIDENTS, "কী ঘটেছে তা বেছে নিন");
  const detail = r.text("detail", "সংক্ষেপে লিখুন", 1000);
  r.check();
  await support.reportIncident(db, actor, { id: r.requestId(), kind, detail, urgent: r.on("urgent") }, now);
  return "অভিযোগটি একজন সুরক্ষা কর্মকর্তার কাছে গেছে।";
});

export const actOn = async (_: FormState, data: FormData) => change("safety", data, async (db, actor, r, now) => {
  const state = r.one("state", { acting: 1, resolved: 1 }, "অবস্থা বেছে নিন");
  const note = r.text("note", "কী করেছেন লিখুন", 1000);
  r.check();
  await support.actOnIncident(db, actor, r.id("incidentId"), { id: r.requestId(), note, state }, now);
  return "পদক্ষেপ রাখা হয়েছে।";
});

export const newGoal = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r, now) => {
  const title = r.text("title", "লক্ষ্যটি লিখুন", 120);
  const kind = r.one("kind", KINDS, "কোন ধরনের সাহায্য তা বেছে নিন");
  r.check();
  await support.addGoal(db, actor, { id: r.requestId(), title, kind, caseId: r.optionalId("caseId") }, now);
  return "লক্ষ্য যোগ হয়েছে।";
});

export const newTask = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r, now) => {
  const title = r.text("title", "কাজটি লিখুন", 160);
  const owner = r.one("owner", TASK_OWNERS, "কে করবেন তা বেছে নিন");
  const dueOn = r.day("dueOn", "শেষ তারিখ দিন");
  if (dueOn && dueOn < dhakaDay(now)) r.fail("dueOn", "আজ বা পরের একটি তারিখ দিন");
  r.check();
  await support.addTask(db, actor, r.id("goalId"), { id: r.requestId(), title, owner, dueOn });
  return "কাজ যোগ হয়েছে।";
});

export const toggleTask = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r, now) => {
  await support.setTask(db, actor, r.id("taskId"), r.on("done"), now);
  return "";
});

export const newCost = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r) => {
  const label = r.text("label", "কিসের খরচ বা সহায়তা লিখুন", 120);
  const kind = r.one("kind", { cost: 1, support: 1 }, "খরচ না সহায়তা বেছে নিন");
  const amount = r.maybeWhole("amount", "টাকার অঙ্ক শুধু সংখ্যায় লিখুন");
  const period = r.one("period", PERIODS, "মাসে না একবারে বেছে নিন");
  r.check();
  await support.addCost(db, actor, r.id("goalId"), { id: r.requestId(), label, kind, amount, period, confirmed: kind === "cost" || r.on("confirmed") });
  return "যোগ হয়েছে।";
});

export const dropItem = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r) => {
  const what = r.one("what", { goal: 1, cost: 1 }, "পেজটি নতুন করে খুলুন");
  r.check();
  await support.dropPlanItem(db, actor, what, r.id("id"));
  return "মুছে ফেলা হয়েছে।";
});

export const account = async (_: FormState, data: FormData) => change("admin", data, async (db, actor, r, now) => {
  const active = r.on("active");
  await support.setAccount(db, actor, r.id("profileId"), active, r.requestId(), now);
  return active ? "অ্যাকাউন্ট চালু হয়েছে।" : "অ্যাকাউন্ট বন্ধ হয়েছে, সে আর কিছু খুলতে পারবে না।";
});
