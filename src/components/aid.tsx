"use client";
import { ArrowLeft, HandCoins, LoaderCircle, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { taka, toBangla } from "@/domain/format";
import { assess, costGap, costGapText, type ServiceFacts } from "@/domain/match";
import { AREAS, NEEDS, PERIODS, type Area, type Need } from "@/domain/options";
import { searchServices, type SearchResult } from "@/server/actions/family";
import { criteriaOf, readDraft, searchForm, type Draft } from "./draft";
import { Choices } from "./fields";
import { ResultCard } from "./result-card";
import { readTab, writeTab, type Back } from "./tab";
import { Notice } from "./ui";

export const AID_TERMS = "অনুসন্ধান বিনা মূল্যে। আর্থিক সহায়তা পাওয়া নিশ্চিত নয়।";

/** The school search as it was when the family went looking for fee help. */
type School = Back & { draft: Draft };
/** The fee question on its own, so it can never overwrite the school search. */
type Aid = { school: string; age?: string; area?: Area | ""; needs: Need[]; searched?: boolean; widened?: boolean };

export function readAid(school: string): Aid | null {
  const aid = readTab<Aid>("aid");
  return aid?.school === school ? aid : null;
}
export function saveAid(school: string, change: Partial<Aid> | Draft) {
  writeTab("aid", { needs: [], ...readAid(school), ...change, school });
}

/** Shown only when the fee alone stands in the way. */
export function CostGap({ service, gap, draft, widened, lang = "bn" }: { service: ServiceFacts; gap: number; draft: Draft; widened?: boolean; lang?: "bn" | "en" }) {
  return (
    <div className="order-first grid basis-full gap-2 rounded-xl bg-sand p-3.5">
      <p className="font-bold">{lang === "en" ? `${taka(gap)} more needed ${service.feePeriod === "month" ? "each month" : "once"}` : costGapText(gap, service.feePeriod)}</p>
      <Link href={`/aid/${service.id}`} className="btn btn-main btn-small justify-self-start" onClick={() => {
        writeTab("back", { id: service.id, widened } satisfies Back);
        writeTab("school", { id: service.id, widened, draft } satisfies School);
        // A new visit starts from the school's needs, not from an older fee question.
        writeTab("aid", null);
      }}><HandCoins aria-hidden className="size-5" />{lang === "en" ? "Look for fee help" : "ফি সহায়তা খুঁজুন"}<span className="sr-only">: {service.title}</span></Link>
    </div>
  );
}

/** Puts the school search back exactly as it was. The finder then checks it again. */
export function BackToSchool({ id }: { id?: string }) {
  const [school, setSchool] = useState<School | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setSchool(readTab<School>("school")), []);
  const mine = school && (!id || school.id === id) ? school : null;
  if (!mine && !id) return null;
  return (
    <Link href={mine ? "/#find" : `/services/${id}`} className="link inline-flex min-h-11 items-center gap-1.5" onClick={() => {
      if (!mine) return;
      writeTab("draft", mine.draft);
      writeTab("back", { id: mine.id, widened: mine.widened } satisfies Back);
    }}><ArrowLeft aria-hidden className="size-4" />আগের স্কুলে ফিরুন</Link>
  );
}

export function AidSearch({ school }: { school: ServiceFacts }) {
  const [answers, setAnswers] = useState<Draft | null>(null);
  const [aid, setAid] = useState<Aid>({ school: school.id, needs: [] });
  const [response, setResponse] = useState<{ aid: Aid; result: SearchResult } | null>(null);
  // A late reply for older choices is ignored.
  const result = response?.aid === aid ? response.result : null;
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);

  const search = (from: Aid, widened = false) => {
    const asked = { ...from, searched: true, widened };
    setAid(asked); saveAid(school.id, asked);
    start(async () => {
      // The school budget is not a price limit for help, so it is left out.
      try { setResponse({ aid: asked, result: await searchServices(searchForm({ kind: "fee_help", age: asked.age, area: asked.area, needs: asked.needs }, widened)) }); }
      catch { setResponse({ aid: asked, result: { error: "সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।" } }); }
    });
  };
  const restore = useEffectEvent(() => {
    const kept = readTab<School>("school");
    const from = kept?.id === school.id ? kept.draft : readDraft();
    const next = readAid(school.id) ?? { school: school.id, age: from.age, area: from.area, needs: from.needs ?? [] };
    setAnswers(from);
    if (next.searched) search(next, next.widened); else setAid(next);
  });
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => restore(), []);
  useEffect(() => { if (result) heading.current?.focus(); }, [result]);

  if (!answers) return <p role="status">আগের খোঁজ আনা হচ্ছে।</p>;
  const criteria = criteriaOf(answers);
  const gap = costGap(assess(school, criteria, new Date()));
  if (!gap) return (
    <div className="grid justify-items-start gap-4">
      <Notice tone="warn" title="এই সেবার জন্য এখন ফি সহায়তার খোঁজ দরকার নেই বা করা যাচ্ছে না"><p>শুধু খরচটুকু বাধা হলে এই পেজ কাজে লাগে। বাজেট বলা না থাকলে, খরচ জানা না থাকলে, আসন বা যাচাই নিয়ে সমস্যা থাকলে আগে সেটি দেখুন।</p></Notice>
      <Link href={`/services/${school.id}`} className="btn btn-main">সেবাটির তথ্য দেখুন</Link>
      <BackToSchool id={school.id} />
    </div>
  );
  const had = answers.needs ?? [], dropped = had.filter((n) => !aid.needs.includes(n));
  const choose = (needs: Need[]) => { const next = { ...aid, needs, searched: false }; setAid(next); saveAid(school.id, next); };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <section className="card grid gap-2" aria-labelledby="gap">
        <h2 id="gap">{costGapText(gap, school.feePeriod)}</h2>
        <p>{school.title}, {school.orgName}। খরচ {PERIODS[school.feePeriod]} {taka(school.feeBdt!)}, আপনার বাজেট {PERIODS[criteria.period]} {taka(criteria.budget!)}।</p>
        <p className="text-soft">সহায়তা খুঁজলে স্কুলের বাজেট বদলাবে না, আর স্কুলে অনুরোধও খুলে যাবে না।</p>
        <BackToSchool id={school.id} />
      </section>
      <form className="card grid gap-5" onSubmit={(e) => { e.preventDefault(); search(aid); }}>
        <Choices legend="ফি সহায়তার বিষয়ে কথা বলতেও কোন সুবিধাগুলো দরকার?" name="needs" options={NEEDS} chosen={aid.needs}
          hint="স্কুলের জন্য বাছা সুবিধাগুলো আগে থেকেই বাছা আছে। এখানে বদলালে স্কুলের খোঁজ বদলাবে না।"
          onChange={(v, on) => choose(on ? [...aid.needs, v as Need] : aid.needs.filter((n) => n !== v))} />
        {(had.length > 0 || aid.needs.length > 0) && <label className="chip justify-self-start"><input type="checkbox" checked={!aid.needs.length} onChange={(e) => choose(e.target.checked ? [] : had)} />আমি শুধু ফি সম্পর্কে জানতে চাই</label>}
        <p role="status" className="empty:hidden">{dropped.length > 0 && `এই খোঁজে থাকছে না: ${dropped.map((n) => NEEDS[n]).join(", ")}। স্কুলের খোঁজে আছে।`}</p>
        <p className="text-soft">একই থাকছে: বয়স {toBangla(criteria.age!)} বছর, {criteria.area ? AREAS[criteria.area] : "যেকোনো এলাকা"}। {AID_TERMS}</p>
        {result?.error && <p role="alert" className="rounded-xl bg-blush p-3 font-semibold text-rust">{result.error}</p>}
        <button className="btn btn-main justify-self-start" disabled={pending}>{pending ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <Search aria-hidden className="size-5" />}{result?.error ? "আবার চেষ্টা করুন" : "সহায়তা খুঁজুন"}</button>
      </form>
      {result?.matches && (
        <section aria-labelledby="results" className="grid gap-4">
          <h2 id="results" ref={heading} tabIndex={-1}>{result.matches.length ? `${toBangla(result.matches.length)}টি ফি সহায়তার খোঁজ মিলেছে` : "মিল পাওয়া যায়নি"}</h2>
          {result.matches.map((m) => m.result.group === "now"
            ? <ResultCard key={m.service.id} match={m} action="সহায়তার খোঁজ নিন" href={`/apply/${m.service.id}?for=${school.id}`} />
            : <ResultCard key={m.service.id} match={m} href={`/services/${m.service.id}`} />)}
          {result.matches.length > 0 && <p className="font-semibold">{AID_TERMS} পাঠানোর আগে নতুন করে সম্মতি দেবেন।</p>}
          {aid.area && !result.widened && !result.matches.some((m) => m.result.group === "now") && <button type="button" className="btn btn-line justify-self-start" disabled={pending} onClick={() => search(aid, true)}>সব এলাকায় খুঁজুন</button>}
          {result.widened && !result.matches.length && <Notice><p>এখন কোনো ফি সহায়তার খোঁজ নেওয়া যাচ্ছে না। স্কুলের সঙ্গে সরাসরি খরচ নিয়ে কথা বলতে পারেন।</p></Notice>}
        </section>
      )}
    </div>
  );
}
