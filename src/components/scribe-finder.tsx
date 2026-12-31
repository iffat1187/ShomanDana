"use client";
import { LoaderCircle, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { toBangla } from "@/domain/format";
import { LANGUAGES, STUDENT_LEVELS } from "@/domain/options";
import { searchScribes, type ScribeResult } from "@/server/actions/family";
import { readDraft, saveDraft, type Draft } from "./draft";
import { SelectField, TextField } from "./fields";
import { ScribeList } from "./scribe-list";

export function ScribeFinder({ tomorrow }: { tomorrow: string }) {
  const [d, setD] = useState<Draft>({ examOn: "", level: "", language: "bn" });
  const [result, setResult] = useState<ScribeResult | null>(null);
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const { examOn, level, language } = readDraft(); if (examOn) setD({ examOn, level: level ?? "", language: language || "bn" }); }, []);
  const set = (change: Draft) => { setD((old) => ({ ...old, ...change })); setResult(null); };
  const free = result?.found?.filter((f) => !f.reasons.length).length ?? 0;
  return (
    <div className="grid gap-6">
      <form className="card grid items-end gap-4 md:grid-cols-[1fr_1fr_1fr_auto]" noValidate onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        saveDraft({ ...d, kind: "scribe" });
        start(async () => {
          try { setResult(await searchScribes(data)); } catch { setResult({ error: "সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।" }); }
          requestAnimationFrame(() => heading.current?.focus());
        });
      }}>
        <TextField label="পরীক্ষার তারিখ" name="examOn" type="date" min={tomorrow} value={d.examOn} onChange={(e) => set({ examOn: e.target.value })} aria-invalid={result?.fields?.examOn ? true : undefined} />
        <SelectField label="শিক্ষার্থীর শ্রেণি" name="level" empty="বেছে নিন" options={STUDENT_LEVELS} value={d.level} onChange={(e) => set({ level: e.target.value as Draft["level"] })} aria-invalid={result?.fields?.level ? true : undefined} />
        <SelectField label="পরীক্ষার ভাষা" name="language" options={LANGUAGES} value={d.language} onChange={(e) => set({ language: e.target.value as Draft["language"] })} />
        <button className="btn btn-main" disabled={pending}>{pending ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <Search aria-hidden className="size-5" />}খুঁজুন</button>
        <div role="alert" className="empty:hidden md:col-span-4">{result?.error && <div className="rounded-xl bg-blush p-3 font-semibold text-rust">{result.fields ? Object.values(result.fields).map((f) => <p key={f}>{f}</p>) : result.error}</div>}</div>
      </form>
      {result?.found && (
        <section className="grid gap-4" aria-labelledby="found">
          <h2 id="found" ref={heading} tabIndex={-1}>{free ? `${toBangla(free)} জন সেদিন সাহায্য করতে পারেন` : "সেদিন কাউকে পাওয়া যায়নি"}</h2>
          <ScribeList found={result.found} href={(id) => `/apply/${result.serviceId}?scribe=${id}`} />
          {!free && result.serviceId && <Link href={`/apply/${result.serviceId}`} className="btn btn-main justify-self-start">স্কুলকে একজন খুঁজে দিতে বলুন</Link>}
        </section>
      )}
    </div>
  );
}
