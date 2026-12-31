"use client";
import { useEffect } from "react";
import { parseWhole } from "@/domain/format";
import { budgetProblem, type Criteria, type ServiceFacts } from "@/domain/match";
import { LANGUAGES } from "@/domain/options";
import { dropTab, readTab, writeTab } from "./tab";
import type { Area, Kind, Language, Need, Period, StudentLevel } from "@/domain/options";

/** Search answers kept in this browser tab only, so nobody types them twice. */
export type Draft = {
  kind?: Kind | ""; age?: string; area?: Area | ""; needs?: Need[]; budget?: string; period?: Period;
  examOn?: string; language?: Language | ""; level?: StudentLevel | "";
};
export type RequestService = Pick<ServiceFacts, "id" | "kind" | "languages" | "feeBdt" | "feePeriod">;

export function draftProblem(s: RequestService, d: Draft): string | null {
  if (s.kind === "scribe") {
    return d.language && !s.languages.includes(d.language)
      ? `এই স্কুল ${LANGUAGES[d.language]} পরীক্ষার অনুরোধ নেয় না। পরীক্ষা অফিসে যোগাযোগ করুন।` : null;
  }
  if (!d.budget?.trim()) return null;
  const amount = parseWhole(d.budget);
  if (amount === null) return "বাজেটের জন্য ০ বা তার বেশি পূর্ণসংখ্যা লিখুন।";
  const problem = budgetProblem(s, amount, d.period ?? "month");
  return problem ? `${problem.reason}। এই বাজেটে অনুরোধ পাঠানো যাবে না।` : null;
}

/** The same answers in the shape the matching rules use. */
export function criteriaOf(d: Draft): Criteria {
  return { kind: d.kind || null, age: parseWhole(d.age ?? ""), area: d.area || null, needs: d.needs ?? [], budget: parseWhole(d.budget ?? ""), period: d.period ?? "month" };
}
export function searchForm(d: Draft, widen = false): FormData {
  const data = new FormData();
  for (const k of ["kind", "age", "area", "budget", "period"] as const) data.set(k, d[k] ?? "");
  d.needs?.forEach((n) => data.append("needs", n));
  if (widen) data.set("widen", "yes");
  return data;
}

export const readDraft = (): Draft => readTab<Draft>("draft") ?? {};
export const saveDraft = (d: Draft) => writeTab("draft", { ...readDraft(), ...d });

/** A sent request needs its answers no longer. Sending a fee question leaves the school search alone. */
export function ClearDraft({ aid }: { aid?: boolean }) {
  useEffect(() => { dropTab(aid ? "aid" : "draft"); }, [aid]);
  return null;
}
