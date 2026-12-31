"use client";
import { useEffect } from "react";
import { parseWhole } from "@/domain/format";
import { budgetProblem, type ServiceFacts } from "@/domain/match";
import { LANGUAGES } from "@/domain/options";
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

const KEY = "sd-draft";

export function readDraft(): Draft {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Draft; } catch { return {}; }
}
export function saveDraft(d: Draft) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...readDraft(), ...d })); } catch { /* Private mode. The form still works. */ }
}
export function ClearDraft() {
  useEffect(() => { try { sessionStorage.removeItem(KEY); } catch { /* Nothing was kept. */ } }, []);
  return null;
}
