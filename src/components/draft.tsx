"use client";
import { useEffect } from "react";
import type { Area, Kind, Language, Need, Period, StudentLevel } from "@/domain/options";

/** Search answers kept in this browser tab only, so nobody types them twice. */
export type Draft = {
  kind?: Kind | ""; age?: string; area?: Area | ""; needs?: Need[]; budget?: string; period?: Period;
  examOn?: string; language?: Language | ""; level?: StudentLevel | "";
};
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
