"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { dhakaDay } from "@/domain/format";
import { COMPARE_MAX } from "@/domain/compare";
import { assess, findServices, serviceAvailability, type Criteria, type Match } from "@/domain/match";
import { AREAS, KINDS, LANGUAGES, NEEDS, PERIODS, SHARED_FIELDS, STUDENT_LEVELS } from "@/domain/options";
import { findScribes, type ScribeMatch } from "@/domain/scribe";
import { actionActor } from "../auth";
import { getService, listScribes, listServices, type Service } from "../catalogue";
import { getDb } from "../db";
import { Refusal } from "../errors";
import { Reader, attempt, isId } from "../form";
import { confirmOutcome, revokeRequest, sendRequest, type NewNeed } from "../requests";

const AGE = "০ থেকে ১৭ বছরের মধ্যে বয়স লিখুন";
const BUDGET = "টাকার অঙ্ক শুধু সংখ্যায় লিখুন";

export type SearchResult = { matches?: Match[]; widened?: boolean; error?: string; fields?: Record<string, string> };

type Asked = { criteria: Criteria } | { error: string; fields?: Record<string, string> };
function readSearch(r: Reader, data: FormData): Asked {
  const criteria: Criteria = {
    kind: r.maybe("kind", KINDS) ?? null, age: data.get("age") ? r.whole("age", 0, 17, AGE) : null, area: r.maybe("area", AREAS) ?? null,
    needs: r.many("needs", NEEDS), budget: r.maybeWhole("budget", BUDGET), period: r.maybe("period", PERIODS) ?? "month",
  };
  try {
    r.check();
    return { criteria };
  } catch (error) {
    if (error instanceof Refusal) return { error: error.message, fields: error.fields };
    throw error;
  }
}

/** Public search. Nothing typed here is stored or logged. */
export async function searchServices(data: FormData): Promise<SearchResult> {
  const r = new Reader(data);
  const asked = readSearch(r, data);
  if ("error" in asked) return asked;
  const all = await listServices(await getDb(), asked.criteria.kind ?? undefined), widen = r.on("widen");
  return { matches: findServices(all, asked.criteria, new Date(), { widen }), widened: widen };
}

export type CompareResult = { matches?: { service: Service; result: Match["result"] }[]; error?: string; fields?: Record<string, string> };

/** Facts and suitability are read again each time, so an old choice never shows an old answer. */
export async function compareServices(data: FormData): Promise<CompareResult> {
  const asked = readSearch(new Reader(data), data);
  if ("error" in asked) return asked;
  const ids = [...new Set(data.getAll("ids").filter(isId))].slice(0, COMPARE_MAX);
  const db = await getDb(), now = new Date();
  const found = (await Promise.all(ids.map((id) => getService(db, id)))).filter((s) => s !== null);
  if (new Set(found.map((s) => s.kind)).size > 1) return { error: "একই ধরনের সেবা তুলনা করা যায়।" };
  return { matches: found.map((service) => ({ service, result: assess(service, asked.criteria, now) })) };
}

export type ScribeResult = { found?: ScribeMatch[]; serviceId?: string; error?: string; fields?: Record<string, string> };

export async function searchScribes(data: FormData): Promise<ScribeResult> {
  const r = new Reader(data);
  const examOn = r.day("examOn", "পরীক্ষার তারিখ দিন");
  if (examOn && examOn <= dhakaDay(new Date())) r.fail("examOn", "আজকের পরের একটি তারিখ দিন");
  const level = r.one("level", STUDENT_LEVELS, "শিক্ষার্থীর শ্রেণি বেছে নিন");
  const language = r.one("language", LANGUAGES, "লেখার ভাষা বেছে নিন");
  try {
    r.check();
  } catch (error) {
    if (error instanceof Refusal) return { error: error.message, fields: error.fields };
    throw error;
  }
  const db = await getDb();
  const now = new Date();
  const schools = (await listServices(db, "scribe")).filter((s) => serviceAvailability(s, now).group === "now");
  if (!schools.length) return { error: "এখন কোনো স্কুল শ্রুতিলেখকের অনুরোধ নিচ্ছে না। পরীক্ষা অফিসে যোগাযোগ করুন।" };
  const service = schools.find((s) => s.languages.includes(language));
  if (!service) {
    const error = `এখন কোনো স্কুল ${LANGUAGES[language]} পরীক্ষার অনুরোধ নিচ্ছে না। পরীক্ষা অফিসে যোগাযোগ করুন।`;
    return { error, fields: { language: error } };
  }
  return { serviceId: service.id, found: findScribes(await listScribes(db, service.branchId), { examOn, level, language }) };
}

export async function send(_: FormState, data: FormData): Promise<FormState> {
  return attempt(async () => {
    const actor = await actionActor("family");
    const r = new Reader(data);
    const caseId = r.optionalId("caseId");
    let need: NewNeed | undefined;
    if (!caseId) {
      const exam = r.on("exam");
      need = {
        age: r.whole("age", 0, 17, AGE), area: r.one("area", AREAS, "এলাকা বেছে নিন"), needs: r.many("needs", NEEDS),
        budget: r.maybeWhole("budget", BUDGET), period: r.maybe("period", PERIODS) ?? "month",
        ...(exam && { examOn: r.day("examOn", "পরীক্ষার তারিখ দিন"), language: r.maybe("language", LANGUAGES), level: r.maybe("level", STUDENT_LEVELS) }),
      };
    }
    r.check();
    const receipt = await sendRequest(await getDb(), actor, {
      requestId: r.requestId(), serviceId: r.id("serviceId"), caseId, need, scribeId: r.optionalId("scribeId"),
      consent: r.on("consent"), fields: r.many("fields", SHARED_FIELDS),
    }, new Date());
    redirect(`/cases/${receipt.caseId}?sent=${r.on("aid") ? "aid" : "1"}`);
  });
}

export async function revoke(_: FormState, data: FormData): Promise<FormState> {
  return attempt(async () => {
    const actor = await actionActor("family");
    const r = new Reader(data);
    if (!r.on("confirm")) throw new Refusal(422, "তুলে নেওয়ার আগে ঘরে টিক দিন।");
    await revokeRequest(await getDb(), actor, r.id("referralId"), { requestId: r.requestId(), version: r.whole("version", 1, 9999, "পেজটি নতুন করে খুলুন") }, new Date());
    revalidatePath("/cases", "layout");
    return "অনুমতি তুলে নেওয়া হয়েছে।";
  });
}

export async function outcome(_: FormState, data: FormData): Promise<FormState> {
  return attempt(async () => {
    const actor = await actionActor("family");
    const r = new Reader(data);
    await confirmOutcome(await getDb(), actor, r.id("caseId"), {
      requestId: r.requestId(), referralId: r.id("referralId"), version: r.whole("version", 1, 9999, "পেজটি নতুন করে খুলুন"),
      outcome: r.one("outcome", { started: 1, not_started: 1 }, "একটি উত্তর বেছে নিন"),
    }, new Date());
    revalidatePath("/cases", "layout");
    return "আপনার উত্তর রাখা হয়েছে।";
  });
}
