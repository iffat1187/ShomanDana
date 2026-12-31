"use server";
import type { FormState } from "@/components/form";
import { AGE_BANDS, AREAS, KINDS, NEEDS, PERIODS } from "@/domain/options";
import { change } from "../change";
import * as family from "../family";

export const save = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r, now) => {
  const id = r.id("serviceId");
  if (r.on("on")) await family.saveService(db, actor, id, now); else await family.dropService(db, actor, id);
  return r.on("on") ? "সংরক্ষণ হয়েছে। এটি আবেদন নয়।" : "সরানো হয়েছে।";
});

export const alertMe = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r) => {
  await family.setAlert(db, actor, r.id("serviceId"), r.on("on"));
  return r.on("on") ? "আসন খুললে “আমার সহায়তা” পেজে জানাব।" : "আর জানানো হবে না।";
});

export const keepPrefs = async (_: FormState, data: FormData) => change("family", data, async (db, actor, r, now) => {
  const prefs = {
    band: r.one("band", AGE_BANDS, "বয়সের পরিসর বেছে নিন"), area: r.one("area", AREAS, "এলাকা বেছে নিন"), goal: r.one("goal", KINDS, "কী সাহায্য দরকার তা বেছে নিন"),
    needs: r.many("needs", NEEDS), budget: r.maybeWhole("budget", "টাকার অঙ্ক শুধু সংখ্যায় লিখুন"), period: r.maybe("period", PERIODS) ?? "month" as const,
  };
  if (!r.on("agree")) r.fail("agree", "রাখার অনুমতি দিতে ঘরে টিক দিন");
  r.check();
  await family.savePrefs(db, actor, prefs, now);
  return "পছন্দ রাখা হয়েছে।";
});

export const forgetPrefs = async (_: FormState, data: FormData) => change("family", data, async (db, actor) => {
  await family.clearPrefs(db, actor);
  return "পছন্দ মুছে ফেলা হয়েছে।";
});
