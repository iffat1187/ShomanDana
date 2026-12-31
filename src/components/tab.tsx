"use client";
import { useEffect } from "react";

/**
 * Small notes kept in this browser tab only: the search answers, the school a
 * family wants to return to, and the comparison list. None of it is sent
 * anywhere until the family searches or gives consent.
 */
const PREFIX = "sd-";

/** Which result to return to, and whether every area was searched. */
export type Back = { id: string; widened?: boolean };

export function readTab<T>(key: string): T | null {
  try { return JSON.parse(sessionStorage.getItem(PREFIX + key) ?? "null") as T | null; } catch { return null; }
}
export function writeTab(key: string, value: unknown) {
  try { sessionStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* Private mode. The page still works. */ }
}
export function dropTab(key: string) {
  try { sessionStorage.removeItem(PREFIX + key); } catch { /* Nothing was kept. */ }
}

/** Signing out or switching account empties the notes. A guest who signs in keeps them. */
export function TabGuard({ who }: { who: string }) {
  useEffect(() => {
    const before = readTab<string>("who");
    if (before && before !== who) {
      try { Object.keys(sessionStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => sessionStorage.removeItem(k)); } catch { /* Nothing was kept. */ }
      window.dispatchEvent(new Event("sd-tab"));
    }
    writeTab("who", who);
  }, [who]);
  return null;
}
