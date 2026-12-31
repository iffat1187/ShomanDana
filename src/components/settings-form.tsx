"use client";
import { useState } from "react";
import { Choices } from "./fields";
import { keep } from "./theme-toggle";

type Prefs = { text: string; contrast: string; theme: string; lang: string };

export function SettingsForm({ start }: { start: Prefs }) {
  const [p, setP] = useState(start);
  const pick = (k: keyof Prefs) => (v: string) => {
    setP((old) => ({ ...old, [k]: v }));
    keep(`sd_${k}`, v);
    if (k !== "lang") document.documentElement.dataset[k] = v;
  };
  return (
    <form className="card grid gap-7">
      <Choices type="radio" legend="লেখার আকার" name="text" options={{ md: "স্বাভাবিক", lg: "বড়", xl: "আরও বড়" }} chosen={[p.text]} onChange={pick("text")} />
      <Choices type="radio" legend="রঙের পার্থক্য" name="contrast" options={{ normal: "স্বাভাবিক", high: "খুব স্পষ্ট" }} chosen={[p.contrast]} onChange={pick("contrast")} />
      <Choices type="radio" legend="পর্দার রঙ" name="theme" options={{ light: "হালকা", dark: "গাঢ়" }} chosen={[p.theme]} onChange={pick("theme")} />
      <Choices type="radio" legend="সেবা খোঁজার ভাষা" name="lang" options={{ bn: "বাংলা", en: "English" }} chosen={[p.lang]} onChange={pick("lang")} hint="ইংরেজি এখন শুধু সেবা খোঁজার প্রশ্নগুলোতে আছে।" />
      <p className="sr-only" role="status">পছন্দ রাখা হয়েছে</p>
    </form>
  );
}
