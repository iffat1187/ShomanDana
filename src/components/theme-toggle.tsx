"use client";
import { Moon, Sun } from "lucide-react";
import { useState } from "react";

export function keep(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function ThemeToggle({ dark: initial }: { dark: boolean }) {
  const [dark, setDark] = useState(initial);
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="গাঢ় রঙ" title={dark ? "হালকা রঙে দেখুন" : "গাঢ় রঙে দেখুন"}
      className="flex h-11 items-center rounded-full border border-edge bg-paper p-1" onClick={() => {
        const next = !dark; setDark(next); keep("sd_theme", next ? "dark" : "light");
        document.documentElement.dataset.theme = next ? "dark" : "light";
      }}>
      {[Sun, Moon].map((Icon, i) => <span key={i} className={`grid size-8 place-items-center rounded-full ${dark === Boolean(i) ? "bg-fill text-on-fill" : "text-soft"}`}><Icon aria-hidden className="size-[1.1rem]" /></span>)}
    </button>
  );
}
