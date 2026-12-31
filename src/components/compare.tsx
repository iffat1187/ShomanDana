"use client";
import { Check, CircleHelp, Columns3, LoaderCircle, Plus, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useState, useSyncExternalStore, useTransition } from "react";
import { COMPARE_MAX, compareRows, differs, mixedPeriods, type Cell } from "@/domain/compare";
import { toBangla } from "@/domain/format";
import { costGap } from "@/domain/match";
import { KINDS, type Kind } from "@/domain/options";
import { compareServices, type CompareResult } from "@/server/actions/family";
import type { Viewer } from "@/server/family";
import { CostGap } from "./aid";
import { draftProblem, readDraft, searchForm, type Draft } from "./draft";
import { GROUPS, Reasons } from "./result-card";
import { SaveButton } from "./save-button";
import { dropTab, readTab, writeTab, type Back } from "./tab";
import { Badge, Empty, Notice } from "./ui";

type Pick = { id: string; title: string; kind: Kind };
const KEY = "compare", NONE = "[]";

const listen = (then: () => void) => { window.addEventListener("sd-tab", then); return () => window.removeEventListener("sd-tab", then); };
const current = () => { try { return sessionStorage.getItem(`sd-${KEY}`) ?? NONE; } catch { return NONE; } };
function usePicks(): [Pick[], (next: Pick[]) => void] {
  const raw = useSyncExternalStore(listen, current, () => NONE);
  return [JSON.parse(raw) as Pick[], (next) => {
    if (next.length) writeTab(KEY, next); else dropTab(KEY);
    window.dispatchEvent(new Event("sd-tab"));
  }];
}

export function CompareButton({ service, lang = "bn" }: { service: Pick; lang?: "bn" | "en" }) {
  const [picks, setPicks] = usePicks();
  const [said, setSaid] = useState("");
  const on = picks.some((p) => p.id === service.id);
  const en = lang === "en";
  const press = () => {
    if (on) { setPicks(picks.filter((p) => p.id !== service.id)); setSaid(""); return; }
    if (picks[0] && picks[0].kind !== service.kind) { setSaid(en ? "Only services of the same kind can be compared. Clear the list below first." : `একই ধরনের সেবা তুলনা করা যায়। তালিকায় এখন “${KINDS[picks[0].kind].label}” আছে, নিচ থেকে সব মুছে আবার চেষ্টা করুন।`); return; }
    if (picks.length >= COMPARE_MAX) { setSaid(en ? "Up to three can be compared. Remove one first." : "একসঙ্গে তিনটি পর্যন্ত তুলনা করা যায়। আগে একটি সরান।"); return; }
    setPicks([...picks, { id: service.id, title: service.title, kind: service.kind }]); setSaid("");
  };
  return (
    <div className="grid gap-1.5">
      <button type="button" className="btn btn-line" onClick={press}>
        {on ? <Check aria-hidden className="size-5" /> : <Plus aria-hidden className="size-5" />}{on ? (en ? "Remove from comparison" : "তুলনা থেকে সরান") : en ? "Add to comparison" : "তুলনায় যোগ করুন"}<span className="sr-only">: {service.title}</span>
      </button>
      <p role="status" className="max-w-sm text-[.93rem] font-semibold text-ask empty:hidden">{said}</p>
    </div>
  );
}

export function CompareTray() {
  const [picks, setPicks] = usePicks();
  const path = usePathname();
  if (!picks.length || path === "/compare") return null;
  return (
    <section aria-label="তুলনার তালিকা" className="tray no-print sticky bottom-0 z-30 border-t-2 border-teal bg-card py-2.5">
      <div className="wrap flex flex-wrap items-center gap-x-4 gap-y-2">
        <p role="status" className="font-semibold">{toBangla(picks.length)}/{toBangla(COMPARE_MAX)}টি বাছা হয়েছে</p>
        <ul className="flex min-w-0 flex-1 flex-wrap gap-2 max-sm:hidden">{picks.map((p) => <li key={p.id} className="flex items-center gap-1 rounded-lg bg-mint ps-3">{p.title}<button type="button" className="grid size-11 place-items-center" aria-label={`তালিকা থেকে সরান: ${p.title}`} onClick={() => setPicks(picks.filter((x) => x.id !== p.id))}><X aria-hidden className="size-4" /></button></li>)}</ul>
        <div className="flex flex-wrap items-center gap-2">
          {picks.length > 1 ? <Link href="/compare" className="btn btn-main btn-small"><Columns3 aria-hidden className="size-5" />তুলনা করুন</Link> : <span className="text-soft">আরও একটি বাছুন</span>}
          <button type="button" className="btn btn-line btn-small" onClick={() => setPicks([])}>সব মুছুন</button>
        </div>
      </div>
    </section>
  );
}

const STATE = { yes: [Check, "text-teal"], no: [X, "text-rust"], unknown: [CircleHelp, "text-ask"] } as const;
function Value({ cell }: { cell: Cell }) {
  if (!cell.state) return <>{cell.text}</>;
  const [Icon, color] = STATE[cell.state];
  return <span className="flex gap-1.5"><Icon aria-hidden className={`mt-1.5 size-4 shrink-0 ${color}`} />{cell.text}</span>;
}

export function CompareView({ viewer }: { viewer: Viewer }) {
  const [picks, setPicks] = usePicks();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [response, setResponse] = useState<{ key: string; result: CompareResult } | null>(null);
  const [tries, setTries] = useState(0);
  const [only, setOnly] = useState(false);
  const [pending, start] = useTransition();
  const key = picks.map((p) => p.id).join(" ");
  const result = response?.key === key ? response.result : null;

  const load = useEffectEvent(() => {
    const answers = readDraft();
    setDraft(answers);
    if (picks.length < 2) return;
    const data = searchForm(answers);
    picks.forEach((p) => data.append("ids", p.id));
    start(async () => {
      try { setResponse({ key, result: await compareServices(data) }); }
      catch { setResponse({ key, result: { error: "সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।" } }); }
    });
  });
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => load(), [key, tries]);

  const back = <Link href="/#find" className="link inline-flex min-h-11 items-center" onClick={() => writeTab("back", { id: picks[0]?.id ?? "", widened: Boolean(readTab("wide")) } satisfies Back)}>খোঁজার ফলে ফিরুন</Link>;
  if (!draft) return <p role="status">তালিকা আনা হচ্ছে।</p>;
  if (picks.length < 2) return <Empty title="তুলনার জন্য অন্তত দুটি সেবা লাগে"><p className="mb-3">খোঁজার ফল বা সেবার পেজ থেকে “তুলনায় যোগ করুন” চাপুন। একই ধরনের দুই বা তিনটি সেবা নেওয়া যায়।</p>{back}</Empty>;
  if (!result) return <p role="status" className="flex items-center gap-2"><LoaderCircle aria-hidden className="size-5 animate-spin" />সবশেষ তথ্য মেলানো হচ্ছে</p>;
  if (!result.matches) return (
    <div role="alert" className="grid justify-items-start gap-3"><Notice tone="bad"><p>{result.fields ? Object.values(result.fields).join(" ") : result.error}</p></Notice>
      <button type="button" className="btn btn-main" disabled={pending} onClick={() => { setResponse(null); setTries(tries + 1); }}>আবার চেষ্টা করুন</button>{back}</div>
  );
  const items = result.matches, now = new Date();
  const rows = compareRows(items, now).filter((r) => !only || differs(r));
  const remove = (id: string) => setPicks(picks.filter((p) => p.id !== id));
  const verdict = (m: (typeof items)[number]) => <div className="grid justify-items-start gap-2"><Badge tone={GROUPS[m.result.group].tone}>{GROUPS[m.result.group].label}</Badge><Reasons result={{ ...m.result, fits: [] }} /></div>;
  const actions = (m: (typeof items)[number]) => (
    <div className="grid justify-items-start gap-2">
      <CostGapIf match={m} draft={draft} />
      {m.result.group === "now" && !draftProblem(m.service, draft) && <Link href={`/apply/${m.service.id}`} className="btn btn-main btn-small">অনুরোধ করুন<span className="sr-only">: {m.service.title}</span></Link>}
      <Link href={`/services/${m.service.id}`} className="btn btn-line btn-small">বিস্তারিত<span className="sr-only">: {m.service.title}</span></Link>
      <SaveButton service={m.service} guest={viewer.who === "guest"} start={viewer.saved[m.service.id]} />
      <button type="button" className="link min-h-11" onClick={() => remove(m.service.id)}>সরিয়ে দিন<span className="sr-only">: {m.service.title}</span></button>
    </div>
  );
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="chip"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />যা আলাদা</label>
        <div className="flex flex-wrap gap-x-5">{back}<button type="button" className="link min-h-11" onClick={() => setPicks([])}>সব মুছুন</button></div>
      </div>
      <p role="status" className="sr-only">{only ? `${toBangla(rows.length)}টি আলাদা বিষয় দেখানো হচ্ছে` : "সব বিষয় দেখানো হচ্ছে"}</p>
      {items.length < picks.length && <Notice tone="warn"><p>বাছা একটি সেবা আর পাওয়া যাচ্ছে না, তাই দেখানো হয়নি।</p></Notice>}
      {mixedPeriods(items.map((m) => m.service)) && <Notice tone="warn"><p>একটির খরচ মাসে মাসে, আরেকটির একবারে। টাকার অঙ্ক দুটি সরাসরি তুলনা করা যায় না।</p></Notice>}
      <div className="card hidden overflow-x-auto md:block" role="region" aria-label="তুলনার টেবিল" tabIndex={0}>
        <table className="table"><caption className="sr-only">বাছা সেবাগুলোর তুলনা</caption>
          <thead><tr><td />{items.map((m) => <th key={m.service.id} scope="col" className="!text-[1.05rem] !text-ink">{m.service.title}</th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">আপনার খোঁজে</th>{items.map((m) => <td key={m.service.id}>{verdict(m)}</td>)}</tr>
            {rows.map((r) => <tr key={r.label}><th scope="row">{r.label}</th>{r.cells.map((c, i) => <td key={items[i]!.service.id}><Value cell={c} /></td>)}</tr>)}
            <tr><th scope="row">এখন যা করতে পারেন</th>{items.map((m) => <td key={m.service.id}>{actions(m)}</td>)}</tr>
          </tbody></table>
      </div>
      <div className="grid gap-5 md:hidden">
        {items.map((m, i) => (
          <article key={m.service.id} className="card grid gap-4"><h2 className="!text-[1.25rem]">{m.service.title}</h2>{verdict(m)}
            <dl className="grid gap-2">{rows.map((r) => <div key={r.label} className="border-b border-line pb-2"><dt className="text-[.93rem] text-soft">{r.label}</dt><dd className="font-medium"><Value cell={r.cells[i]!} /></dd></div>)}</dl>
            {actions(m)}</article>
        ))}
      </div>
    </div>
  );
}

function CostGapIf({ match, draft }: { match: NonNullable<CompareResult["matches"]>[number]; draft: Draft }) {
  const gap = costGap(match.result);
  return gap > 0 ? <CostGap service={match.service} gap={gap} draft={draft} /> : null;
}
