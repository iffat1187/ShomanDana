"use client";
import { LoaderCircle, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { showDay, showTime, toBangla } from "@/domain/format";
import { AREAS, LANGUAGES, STUDENT_LEVELS } from "@/domain/options";
import { byDistance, showDistance } from "@/domain/place";
import { searchScribes, type ScribeResult } from "@/server/actions/family";
import type { CentrePoint, ScribeBranch } from "@/server/places";
import { BranchMap } from "./branch-map";
import { readDraft, saveDraft, type Draft } from "./draft";
import { SelectField, TextField } from "./fields";
import { WherePicker, useWhere } from "./near";
import { ScribeList } from "./scribe-list";
import { Badge, Notice } from "./ui";

export function ScribeFinder({ tomorrow, centres, only }: { tomorrow: string; centres: CentrePoint[]; only?: { id: string; name: string } }) {
  const [draft, setD] = useState<Draft | null>(null);
  const d = draft ?? { examOn: "", level: "", language: "bn" };
  const [response, setResponse] = useState<{ draft: Draft; result: ScribeResult } | null>(null);
  // Ignore late responses when any answer changed during the search.
  const result = response?.draft === d ? response.result : null;
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const { examOn, level, language } = readDraft();
    // Enable the fields only once restoring the draft can no longer overwrite typing.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setD({ examOn: examOn ?? "", level: level ?? "", language: language || "bn" });
  }, []);
  useEffect(() => { if (result) heading.current?.focus(); }, [result]);
  const set = (change: Draft) => {
    const next = { ...d, ...change };
    setD(next);
    saveDraft(next);
  };
  const where = useWhere(centres);
  const [all, setAll] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const mine = only && !all ? only : undefined;
  const schools = result?.schools?.filter((s) => !mine || s.id === mine.id) ?? [];
  // Distance comes last: a nearer school with nobody free never passes one that can help.
  const ready = byDistance(schools.filter((s) => s.free), where.origin, where.radius);
  const none = byDistance(schools.filter((s) => !s.free), where.origin, where.radius);
  const near = [...ready.near, ...none.near], unlocated = [...ready.unlocated, ...none.unlocated];
  const free = [...near.map((n) => n.item), ...unlocated].reduce((sum, s) => sum + s.free, 0);
  const pick = (id: string) => { setPicked(id); document.getElementById(`school-${id}`)?.scrollIntoView({ block: "nearest" }); };
  const school = (s: ScribeBranch, distance: string) => (
    <li key={s.id} id={`school-${s.id}`} className={`grid scroll-mt-4 gap-4 rounded-2xl border-2 p-4 ${picked === s.id && near.some((n) => n.item.id === s.id) ? "border-teal" : "border-line"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3>{s.org}</h3><p className="text-soft">{s.label}, {AREAS[s.area]}{distance && ` · ${distance}`}</p>
          <p className="text-[.93rem] text-soft">প্রমাণ দেখা হয়েছে {showDay(s.checkedAt)}, আসনের তথ্য {showDay(s.capacityAt)}</p></div>
        <Badge tone={s.free ? "good" : "warn"}>{s.free ? `${toBangla(s.free)} জন ফাঁকা` : "সেদিন কেউ ফাঁকা নেই"}</Badge>
      </div>
      <ScribeList found={s.found} href={(id) => `/apply/${s.serviceId}?scribe=${id}`} />
      {!s.free && <Link href={`/apply/${s.serviceId}`} className="btn btn-main justify-self-start">স্কুলকে একজন খুঁজে দিতে বলুন<span className="sr-only">: {s.org}</span></Link>}
    </li>
  );
  return (
    <div className="grid gap-6">
      <form className="card grid items-end gap-4 md:grid-cols-[1fr_1fr_1fr_auto]" noValidate onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        saveDraft({ ...d, kind: "scribe" });
        start(async () => {
          try { setResponse({ draft: d, result: await searchScribes(data) }); }
          catch { setResponse({ draft: d, result: { error: "সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।" } }); }
        });
      }}>
        <TextField label="পরীক্ষার তারিখ" name="examOn" disabled={!draft} type="date" min={tomorrow} value={d.examOn} onChange={(e) => set({ examOn: e.target.value })} aria-invalid={result?.fields?.examOn ? true : undefined} />
        <SelectField label="শিক্ষার্থীর শ্রেণি" name="level" disabled={!draft} empty="বেছে নিন" options={STUDENT_LEVELS} value={d.level} onChange={(e) => set({ level: e.target.value as Draft["level"] })} aria-invalid={result?.fields?.level ? true : undefined} />
        <SelectField label="পরীক্ষার ভাষা" name="language" disabled={!draft} options={LANGUAGES} value={d.language} aria-invalid={result?.fields?.language ? true : undefined} onChange={(e) => set({ language: e.target.value as Draft["language"] })} />
        <button className="btn btn-main" disabled={!draft || pending}>{pending ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <Search aria-hidden className="size-5" />}খুঁজুন</button>
        <div role="alert" className="empty:hidden md:col-span-4">{result?.error && <div className="rounded-xl bg-blush p-3 font-semibold text-rust">{result.fields ? Object.values(result.fields).map((f) => <p key={f}>{f}</p>) : result.error}</div>}</div>
      </form>
      <WherePicker where={where} centres={centres} />
      {mine && <Notice title={`শুধু ${mine.name}-এর শ্রুতিলেখক দেখানো হবে`}><button type="button" className="link" onClick={() => setAll(true)}>সব স্কুল দেখুন</button></Notice>}
      {result?.schools && (
        <section className="grid gap-4" aria-labelledby="found">
          <div><h2 id="found" ref={heading} tabIndex={-1}>{free ? `${toBangla(free)} জন সেদিন সাহায্য করতে পারেন` : "সেদিন কাউকে পাওয়া যায়নি"}</h2>
            <p className="text-soft">{toBangla(schools.length)}টি স্কুলে খোঁজা হয়েছে, {showTime(result.at!)}-এর তথ্য। ঠিকানা স্কুলের, কোনো শ্রুতিলেখকের নয়। পাঠানোর সময় আবার মিলিয়ে দেখা হয়।</p></div>
          {!schools.length && <Notice tone="warn"><p>এই স্কুল এখন এই ভাষার অনুরোধ নিচ্ছে না। <button type="button" className="link" onClick={() => setAll(true)}>সব স্কুল দেখুন</button></p></Notice>}
          {schools.length > 0 && !near.length && where.radius !== null && <Notice tone="warn" title={`${toBangla(where.radius)} কিমির মধ্যে কোনো স্কুল নেই`}><button type="button" className="link" onClick={() => where.setRadius(null)}>সব দূরত্ব দেখুন</button></Notice>}
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
            <div className="grid gap-5">
              {near.length > 0 && <ul className="grid gap-4" aria-label="দূরত্ব জানা স্কুল">{near.map(({ item, km }) => school(item, km === null ? "" : showDistance(km, where.origin!.loose)))}</ul>}
              {unlocated.length > 0 && <div className="grid gap-3"><h3>যেসব স্কুলের দূরত্ব জানা নেই</h3><ul className="grid gap-4">{unlocated.map((s) => school(s, "দূরত্ব জানা নেই"))}</ul></div>}
            </div>
            {near.length > 0 && <aside className="max-lg:order-first lg:sticky lg:top-4"><BranchMap label="শ্রুতিলেখক দেওয়া স্কুলের মানচিত্র" selected={picked} onSelect={pick}
              places={[
                ...near.map(({ item: s }) => ({ id: s.id, point: s.point!, title: s.org, note: s.free ? `${toBangla(s.free)} জন ফাঁকা` : "সেদিন কেউ ফাঁকা নেই" })),
                ...centres.filter((c) => where.place === `centre:${c.code}`).map((c) => ({ id: `c-${c.code}`, point: { lat: c.lat, lng: c.lng, demo: c.demo }, title: c.name, note: "বেছে নেওয়া পরীক্ষাকেন্দ্র", centre: true })),
              ]} /></aside>}
          </div>
        </section>
      )}
    </div>
  );
}
