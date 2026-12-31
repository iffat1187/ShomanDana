"use client";
import { ArrowRight, ExternalLink, List, Map as MapIcon, RefreshCw, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { showDay, showTime, toBangla } from "@/domain/format";
import { AREAS, KINDS, NEEDS, keysOf } from "@/domain/options";
import {
  FEE_FILTERS, NO_FILTER, PROGRAMME_STATES, STATE_FILTERS, byDistance, directionsUrl, filterBranches, showDistance,
  type BranchCard, type FoundBranch, type PlaceFilter, type ProgrammeState,
} from "@/domain/place";
import type { CentrePoint } from "@/server/places";
import { BranchMap } from "./branch-map";
import { SelectField, TextField } from "./fields";
import { WherePicker, useWhere } from "./near";
import { fee } from "./result-card";
import { Badge, Empty, type Tone } from "./ui";

const TONES: Record<ProgrammeState, Tone> = { open: "good", waitlist: "warn", full: "bad", stale: "warn", unknown: "plain", waiting: "warn", expired: "bad", stopped: "bad" };
const FACILITY = [["entrance", "ঢোকার পথ"], ["route", "যাওয়ার রাস্তা"], ["toilet", "শৌচাগার"]] as const;

export function InstitutionExplorer({ branches, centres, at }: { branches: BranchCard[]; centres: CentrePoint[]; at: Date }) {
  const [f, setF] = useState<PlaceFilter>(NO_FILTER);
  const [view, setView] = useState<"list" | "map">("list");
  const [picked, setPicked] = useState<string | null>(null);
  const where = useWhere(centres);
  const router = useRouter();
  const [busy, refresh] = useTransition();
  const panel = useRef<HTMLElement>(null);
  const cards = useRef<HTMLDivElement>(null);
  const set = (change: Partial<PlaceFilter>) => setF((old) => ({ ...old, ...change }));

  // Coming back to the tab reads the seats again. Nothing here claims to be live.
  useEffect(() => {
    const back = () => { if (!document.hidden) router.refresh(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [router]);

  const found = byDistance(filterBranches(branches, f, (a) => AREAS[a]), where.origin, where.radius);
  const shown: { b: FoundBranch; distance: string }[] = [
    ...found.near.map(({ item, km }) => ({ b: item, distance: km === null ? "" : showDistance(km, where.origin!.loose) })),
    ...found.unlocated.map((b) => ({ b, distance: "দূরত্ব জানা নেই" })),
  ];
  // A branch that the filters hide is no longer selected.
  const selected = shown.find((s) => s.b.id === picked);
  const filtered = JSON.stringify(f) !== JSON.stringify(NO_FILTER);
  const pick = (id: string) => {
    setPicked(id);
    if (view === "list") requestAnimationFrame(() => cards.current?.querySelector(`[data-branch="${id}"]`)?.scrollIntoView({ block: "nearest" }));
  };
  const orgs = new Set(shown.map((s) => s.b.orgId)).size, programmes = shown.reduce((n, s) => n + s.b.matching.length, 0);
  const views = [["list", "তালিকা", List], ["map", "মানচিত্র", MapIcon]] as const;

  return (
    <div className="grid gap-6">
      <form className="card grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(e) => e.preventDefault()}>
        <div className="sm:col-span-2 lg:col-span-1"><TextField label="নাম বা এলাকা" name="text" type="search" autoComplete="off" value={f.text} onChange={(e) => set({ text: e.target.value })} /></div>
        <SelectField label="কী ধরনের সেবা" name="kind" empty="সব" options={Object.fromEntries(keysOf(KINDS).map((k) => [k, KINDS[k].label]))} value={f.kind} onChange={(e) => set({ kind: e.target.value as PlaceFilter["kind"] })} />
        <SelectField label="দরকারি সুবিধা" name="need" empty="যেকোনো" options={NEEDS} value={f.need} onChange={(e) => set({ need: e.target.value as PlaceFilter["need"] })} />
        <SelectField label="খরচ" name="fee" empty="যেকোনো" options={FEE_FILTERS} value={f.fee} onChange={(e) => set({ fee: e.target.value as PlaceFilter["fee"] })} />
        <SelectField label="আসন" name="state" empty="সব" options={STATE_FILTERS} value={f.state} onChange={(e) => set({ state: e.target.value as PlaceFilter["state"] })} />
      </form>
      <WherePicker where={where} centres={centres} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p role="status" className="font-bold">{toBangla(orgs)}টি প্রতিষ্ঠান, {toBangla(shown.length)}টি শাখা, {toBangla(programmes)}টি সেবা</p>
          <p className="text-soft">কাল্পনিক নমুনা, দেশের সব প্রতিষ্ঠানের তালিকা নয়। {showTime(at)}-এর তথ্য।</p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-line btn-small" disabled={busy} onClick={() => refresh(() => router.refresh())}><RefreshCw aria-hidden className={`size-4 ${busy ? "animate-spin" : ""}`} />আবার দেখুন</button>
          <div role="group" aria-label="কীভাবে দেখবেন" className="flex gap-1 rounded-xl border border-edge p-1 lg:hidden">
            {views.map(([id, label, Icon]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={`flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold ${view === id ? "bg-fill text-on-fill" : ""}`}><Icon aria-hidden className="size-4" />{label}</button>)}
          </div>
        </div>
      </div>

      {!shown.length && (
        <Empty title={where.radius !== null ? `${toBangla(where.radius)} কিমির মধ্যে এমন সেবা পাওয়া যায়নি` : "এমন সেবা পাওয়া যায়নি"}>
          <p>দরকারি সুবিধা বাদ দেওয়া হয়নি। {where.radius !== null ? "দূরত্ব বাড়িয়ে দেখতে পারেন।" : "অন্য এলাকা বা সেবা দেখতে পারেন।"}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {where.radius !== null && <button type="button" className="btn btn-main" onClick={() => where.setRadius(null)}>সব দূরত্ব দেখুন</button>}
            {filtered && <button type="button" className="btn btn-line" onClick={() => setF(NO_FILTER)}>বাছাই মুছুন</button>}
          </div>
        </Empty>
      )}
      {shown.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_27rem]">
          <div ref={cards} className={view === "map" ? "max-lg:hidden" : ""}>
            <ul className="grid gap-4" aria-label="প্রতিষ্ঠানের তালিকা">
              {shown.map(({ b, distance }) => <li key={b.id} data-branch={b.id} className={`card scroll-my-4 !border-2 ${selected?.b.id === b.id ? "!border-teal" : ""}`}>
                <BranchDetail b={b} distance={distance} filtered={filtered}>
                  {b.point && <button type="button" className="btn btn-line btn-small" aria-pressed={selected?.b.id === b.id} onClick={() => { setPicked(b.id); setView("map"); requestAnimationFrame(() => panel.current?.focus()); }}><MapIcon aria-hidden className="size-4" />মানচিত্রে দেখুন<span className="sr-only">: {b.org}</span></button>}
                </BranchDetail>
              </li>)}
            </ul>
          </div>
          <aside className={`grid gap-4 lg:sticky lg:top-4 ${view === "list" ? "max-lg:hidden" : ""}`}>
            {found.near.length > 0
              ? <BranchMap label="প্রতিষ্ঠানের মানচিত্র" className="h-[min(26rem,60vh)]" selected={selected?.b.id} onSelect={pick}
                places={[
                  ...found.near.map(({ item: b }) => ({ id: b.id, point: b.point!, title: b.org, note: `${b.label}, ${AREAS[b.area]}। ${toBangla(b.matching.length)}টি সেবা` })),
                  ...centres.filter((c) => where.place === `centre:${c.code}`).map((c) => ({ id: `c-${c.code}`, point: { lat: c.lat, lng: c.lng, demo: c.demo }, title: c.name, note: "বেছে নেওয়া পরীক্ষাকেন্দ্র", centre: true })),
                ]} />
              : <p className="card">এই প্রতিষ্ঠানগুলোর অবস্থান জানা নেই, তাই মানচিত্রে দেখানো যায় না। তালিকায় দেখুন।</p>}
            {found.unlocated.length > 0 && found.near.length > 0 && <p className="text-soft">{toBangla(found.unlocated.length)}টি শাখার অবস্থান জানা নেই। সেগুলো শুধু তালিকায় আছে।</p>}
            <div aria-live="polite" className="lg:hidden">
              {selected ? <section ref={panel} tabIndex={-1} className="card !border-2 !border-teal" aria-label="বেছে নেওয়া প্রতিষ্ঠান">
                <button type="button" className="link mb-2 flex items-center gap-1" onClick={() => setPicked(null)}><X aria-hidden className="size-4" />বন্ধ করুন</button>
                <BranchDetail b={selected.b} distance={selected.distance} filtered={filtered} />
              </section> : <p className="text-soft">একটি চিহ্ন বেছে নিলে প্রতিষ্ঠানের তথ্য এখানে আসবে।</p>}
            </div>
            <p role="status" className="sr-only max-lg:hidden">{selected ? `বেছে নেওয়া হয়েছে: ${selected.b.org}` : ""}</p>
          </aside>
        </div>
      )}
    </div>
  );
}

function BranchDetail({ b, distance, filtered, children }: { b: FoundBranch; distance: string; filtered: boolean; children?: React.ReactNode }) {
  const way = directionsUrl(b.point);
  const rest = b.programmes.length - b.matching.length;
  const scribe = b.programmes.find((p) => p.kind === "scribe" && p.state === "open");
  return (
    <div className="grid gap-3">
      <div><h2 className="!text-[1.3rem]">{b.org}</h2><p className="text-soft">{b.label}, {AREAS[b.area]}{distance && ` · ${distance}`}</p></div>
      <ul className="grid gap-3">
        {b.matching.map((p) => (
          <li key={p.id} className="grid gap-1 border-t border-line pt-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <Link href={`/services/${p.id}`} className="link">{p.title}</Link><Badge tone={TONES[p.state]}>{PROGRAMME_STATES[p.state]}</Badge>
            </div>
            <p>{KINDS[p.kind].label} · বয়স {toBangla(p.minAge)}–{toBangla(p.maxAge)} · {fee(p)}</p>
            {p.supports.length > 0 && <p>সুবিধা: {p.supports.map((n) => NEEDS[n]).join(", ")}</p>}
            <p className="text-[.93rem] text-soft">{p.checkedAt ? `প্রমাণ দেখা হয়েছে ${showDay(p.checkedAt)}` : "প্রমাণ দেখা হয়নি"}, আসনের তথ্য {showDay(p.capacityAt)}</p>
          </li>
        ))}
      </ul>
      {filtered && rest > 0 && <p className="text-soft">এই শাখার আরও {toBangla(rest)}টি সেবা আপনার বাছাইয়ে মেলেনি।</p>}
      <details><summary className="link w-fit">প্রবেশের সুবিধা</summary>
        <dl className="mt-2 grid gap-1">{FACILITY.map(([k, label]) => <div key={k}><dt className="inline font-semibold">{label}: </dt><dd className="inline">{b[k] ?? "জানা নেই, আগে জেনে নিন"}</dd></div>)}</dl>
        {b.accessCheckedOn && <p className="mt-1 text-[.93rem] text-soft">দেখা হয়েছে {showDay(b.accessCheckedOn)}</p>}
      </details>
      <div className="flex flex-wrap items-center gap-2">
        {scribe && <Link href={`/scribes?branch=${b.id}`} className="btn btn-main btn-small">শ্রুতিলেখক খুঁজুন<span className="sr-only">: {b.org}</span><ArrowRight aria-hidden className="size-4" /></Link>}
        {children}
        {way ? <a href={way} target="_blank" rel="noopener noreferrer" className="btn btn-line btn-small">Google Maps-এ পথ দেখুন<ExternalLink aria-hidden className="size-4" /></a>
          : b.point?.demo && <span className="text-[.93rem] text-soft">কাল্পনিক ঠিকানা, তাই পথ দেখানো হয় না</span>}
      </div>
    </div>
  );
}
