"use client";
import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { LoaderCircle, Search } from "lucide-react";
import { EN_AREAS, EN_KINDS, EN_NEEDS, EN_PERIODS } from "@/domain/english";
import { toBangla } from "@/domain/format";
import { costGap } from "@/domain/match";
import { AREAS, KINDS, NEEDS, PERIODS, keysOf, type Need } from "@/domain/options";
import { searchServices, type SearchResult } from "@/server/actions/family";
import type { Viewer } from "@/server/family";
import { keep } from "./theme-toggle";
import { CostGap } from "./aid";
import { CompareButton } from "./compare";
import { readDraft, saveDraft, searchForm, type Draft } from "./draft";
import { Choices, SelectField, TextField } from "./fields";
import { KIND_SCENES } from "./art/scenes";
import { ResultCard } from "./result-card";
import { SaveButton } from "./save-button";
import { dropTab, readTab, writeTab, type Back } from "./tab";
import { Notice } from "./ui";

const TEXT = {
  bn: { ask: "কী সাহায্য দরকার?", unsure: "নিশ্চিত নই, সব দেখান", age: "শিশুর বয়স", ageHint: "০ থেকে ১৭ বছর", area: "এলাকা", any: "যেকোনো এলাকা",
    needs: "কোন সুবিধা থাকতেই হবে?", needsHint: "একাধিক বাছতে পারেন। রোগের নাম বা সনদ লাগে না।", budget: "সর্বোচ্চ খরচ, টাকায়", budgetHint: "ইচ্ছা হলে লিখুন", period: "খরচের হিসাব",
    find: "সেবা খুঁজুন", next: "পরের প্রশ্ন", skip: "এটি বাদ দিন", back: "আগের প্রশ্ন", step: "প্রশ্ন", guided: "এক এক করে জিজ্ঞাসা করুন", all: "সব প্রশ্ন একসঙ্গে" },
  en: { ask: "What help is needed?", unsure: "Not sure, show everything", age: "Child's age", ageHint: "0 to 17 years", area: "Area", any: "Any area",
    needs: "What must be available?", needsHint: "Pick as many as you need. No diagnosis or certificate is asked for.", budget: "Highest cost, in taka", budgetHint: "Optional", period: "Cost is counted",
    find: "Find services", next: "Next question", skip: "Skip this", back: "Previous question", step: "Question", guided: "Ask me one at a time", all: "Show all questions" },
};

const BLANK: Draft = { kind: "", age: "", area: "", needs: [], budget: "", period: "month" };

const NOBODY: Viewer = { who: null, saved: {} };

export function Finder({ lang: initial = "bn", viewer = NOBODY, prefs }: { lang?: "bn" | "en"; viewer?: Viewer; prefs?: Draft }) {
  const [lang, setLang] = useState(initial);
  const [step, setStep] = useState<number | null>(null);
  const [d, setD] = useState<Draft>(BLANK);
  const [response, setResponse] = useState<{ draft: Draft; result: SearchResult } | null>(null);
  // Ignore late responses when any answer changed during the search.
  const result = response?.draft === d ? response.result : null;
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const t = TEXT[lang];
  const show = (n: number) => step === null || step === n;

  const target = useRef("");

  const search = (widen = false, answers = d) => {
    saveDraft(answers); writeTab("wide", widen);
    start(async () => {
      try { setResponse({ draft: answers, result: await searchServices(searchForm(answers, widen)) }); }
      catch { setResponse({ draft: answers, result: { error: "সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।" } }); }
    });
  };
  // The saved answers live in the browser, so they are read after the page loads.
  // Someone coming back from a result gets the same search again, checked afresh.
  const restore = useEffectEvent(() => {
    const saved = { ...BLANK, ...prefs, ...readDraft() }, back = readTab<Back>("back");
    setD(saved);
    if (back) { dropTab("back"); target.current = back.id; search(back.widened, saved); }
  });
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => restore(), []);

  useEffect(() => {
    if (!result) return;
    const card = target.current && document.getElementById(`service-${target.current}`);
    target.current = "";
    (card || heading.current)?.focus();
  }, [result]);
  const leave = (id: string) => writeTab("back", { id, widened: result?.widened } satisfies Back);
  const set = (change: Draft) => {
    setD((old) => ({ ...old, ...change }));
    saveDraft(change);
  };
  const ready = result?.matches?.filter((m) => m.result.group === "now").length ?? 0;

  const searched = Boolean(result?.matches);
  const other = lang === "bn" ? "en" : "bn";
  const submit = () => { if (step !== null && step < 3) setStep(step + 1); else search(); };

  return (
    <form className="grid gap-9" lang={lang} noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 id="ask" className="!text-[1.9rem]">{t.ask}</h2>
          <div className="flex gap-5">
            <button type="button" className="link min-h-11" onClick={() => setStep(step === null ? 0 : null)}>{step === null ? t.guided : t.all}</button>
            <button type="button" className="link min-h-11" lang={other} onClick={() => { setLang(other); keep("sd_lang", other); }}>{other === "en" ? "English" : "বাংলা"}</button>
          </div>
        </div>
        {show(0) && (
          <div role="radiogroup" aria-labelledby="ask" className="grid gap-3">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
              {keysOf(KINDS).map((k) => {
                const Scene = KIND_SCENES[k];
                return (
                  <label key={k} className="scene-card">
                    <div className="pic"><Scene /></div>
                    <span className="flex items-start gap-2.5 p-3 sm:p-4">
                      <input type="radio" name="kind" value={k} checked={d.kind === k} onChange={() => set({ kind: k })} className="mt-1.5 size-[1.15rem] shrink-0 accent-teal" />
                      <span><span className="font-head text-[1.15rem] font-bold leading-snug sm:text-[1.3rem]">{lang === "bn" ? KINDS[k].label : EN_KINDS[k]}</span>
                        {lang === "bn" && <span className="block text-[.95rem] leading-normal text-soft max-sm:hidden">{KINDS[k].hint}</span>}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <label className="chip justify-self-start"><input type="radio" name="kind" value="" checked={!d.kind} onChange={() => set({ kind: "" })} />{t.unsure}</label>
          </div>
        )}
      </div>
    <div className={searched ? "grid items-start gap-6 lg:grid-cols-[minmax(0,25rem)_1fr]" : ""}>
      <div className={`card grid gap-5 ${searched || step !== null ? "" : "lg:grid-cols-[1fr_1.15fr] lg:gap-x-10"}`}>
        {step !== null && <p className="font-semibold text-soft" aria-live="polite">{t.step} {lang === "bn" ? `${toBangla(step + 1)}/৪` : `${step + 1}/4`}</p>}
        {show(1) && (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={t.age} name="age" inputMode="numeric" hint={t.ageHint} value={d.age ?? ""} onChange={(e) => set({ age: e.target.value })}
              aria-invalid={result?.fields?.age ? true : undefined} />
            <SelectField label={t.area} name="area" empty={t.any} options={lang === "bn" ? AREAS : EN_AREAS} value={d.area ?? ""} onChange={(e) => set({ area: e.target.value as Draft["area"] })} />
          </div>
        )}
        {show(2) && (
          <Choices legend={t.needs} hint={t.needsHint} name="needs" options={lang === "bn" ? NEEDS : EN_NEEDS} chosen={d.needs}
            onChange={(v, on) => set({ needs: on ? [...(d.needs ?? []), v as Need] : d.needs?.filter((n) => n !== v) })} />
        )}
        {show(3) && (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={t.budget} name="budget" inputMode="numeric" hint={t.budgetHint} value={d.budget ?? ""} onChange={(e) => set({ budget: e.target.value })}
              aria-invalid={result?.fields?.budget ? true : undefined} />
            <SelectField label={t.period} name="period" options={lang === "bn" ? PERIODS : EN_PERIODS} value={d.period} onChange={(e) => set({ period: e.target.value as Draft["period"] })} />
          </div>
        )}
        <div className="grid content-end gap-3">
        <div role="alert" className="empty:hidden">
          {result?.error && <div className="rounded-xl bg-blush p-3 font-semibold text-rust">{result.fields ? Object.values(result.fields).map((f) => <p key={f}>{f}</p>) : result.error}</div>}
        </div>
        <div className="flex flex-wrap gap-2">
          {step !== null && step > 0 && <button type="button" className="btn btn-line" onClick={() => setStep(step - 1)}>{t.back}</button>}
          {step !== null && step < 3 && <button type="button" className="btn btn-line" onClick={() => {
            set([{ kind: "" }, { age: "", area: "" }, { needs: [] }][step] as Draft); setStep(step + 1);
          }}>{t.skip}</button>}
          <button className="btn btn-main grow" disabled={pending}>
            {pending ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <Search aria-hidden className="size-5" />}
            {step !== null && step < 3 ? t.next : t.find}
          </button>
        </div>
        </div>
      </div>

      {searched && <section aria-labelledby="results" className="grid gap-4">
        <h2 id="results" ref={heading} tabIndex={-1} aria-live="polite">
          {result?.matches?.length ? `${toBangla(result.matches.length)}টি সেবা মিলেছে, ${toBangla(ready)}টিতে এখন অনুরোধ করা যায়` : "মিল পাওয়া যায়নি"}
        </h2>
        {result?.matches?.map((m) => (
          <ResultCard key={m.service.id} match={m} href={`/services/${m.service.id}`} onLeave={() => leave(m.service.id)}>
            {costGap(m.result) > 0 && <CostGap service={m.service} gap={costGap(m.result)} draft={d} widened={result.widened} lang={lang} />}
            {viewer.who && <CompareButton service={m.service} lang={lang} />}
            {viewer.who && <SaveButton service={m.service} guest={viewer.who === "guest"} start={viewer.saved[m.service.id]} lang={lang} />}
          </ResultCard>
        ))}
        {result?.matches && !result.widened && d.area && ready === 0 && (
          <Notice tone="warn" title="অন্য এলাকায় খুঁজবেন?">
            <p>আপনার বাছা সব সুবিধা আগের মতোই থাকবে, শুধু এলাকা বাড়বে।</p>
            <button type="button" className="btn btn-main mt-3" onClick={() => search(true)} disabled={pending}>সব এলাকায় খুঁজুন</button>
          </Notice>
        )}
        {result?.widened && !result.matches?.length && (
          <Notice tone="plain" title="সব এলাকাতেও মেলেনি">
            <p>কোন সুবিধা ছাড়া চলবে কি না তা আপনিই ঠিক করবেন। একটি সুবিধা বাদ দিয়ে আবার খুঁজতে পারেন, অথবা “নিশ্চিত নই” বেছে সব সেবা দেখতে পারেন।</p>
          </Notice>
        )}
      </section>}
    </div>
    {!searched && prefs && <p className="-mt-4 text-soft">আপনার রাখা পছন্দ আগে থেকে বসানো আছে। এখানে বদলালে শুধু এই খোঁজ বদলাবে।</p>}
    {!searched && !prefs && <p className="-mt-4 text-soft">খুঁজতে অ্যাকাউন্ট, ফোন বা রোগের সনদ লাগে না। আপনার লেখা কোথাও জমা হয় না।</p>}
    </form>
  );
}
