import type { Metadata } from "next";
import Link from "next/link";
import { Printer } from "lucide-react";
import { SelectField, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Beside, Badge, Empty, Notice, PageHead, type Tone } from "@/components/ui";
import { PAPER_FIELDS, changedFields, checkGaps, finishOf, type Gap } from "@/domain/exam";
import { dhakaDay, showDay, showDayTime, showTime, toBangla, toDhakaInput } from "@/domain/format";
import { addPaper, ownPaper, removePaper, seen } from "@/server/actions/exams";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { addablePapers, listJourneys, paperHistory, timetable, type MyPaper } from "@/server/exams";

export const metadata: Metadata = { title: "পরীক্ষার সময়সূচি" };

const mins = (n: number) => `${toBangla(Math.abs(n))} মিনিট`;
function gapText(g: Gap): [Tone, string, string] {
  switch (g.state) {
    case "overlap": return ["bad", "দুটি পরীক্ষা একই সময়ে", `আগেরটি শেষ হতে ${mins(g.minutes)} বাকি থাকতেই পরেরটিতে পৌঁছাতে হবে। অফিসে জানান।`];
    case "short": return ["bad", `${mins(g.minutes)} কম পড়ছে`, "যাতায়াত, দেরি ও বিশ্রাম ধরলে সময়মতো পৌঁছানো যাবে না। অন্য পথ দেখুন বা অফিসে জানান।"];
    case "unknown": return ["warn", "যাতায়াতের সময় দেওয়া হয়নি", `মাঝে ${mins(g.minutes)} আছে, কিন্তু কেন্দ্র আলাদা।`];
    case "ok": return ["good", `হাতে ${mins(g.minutes)} থাকবে`, ""];
  }
}

function OwnFields({ p, k }: { p?: MyPaper; k: string }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2"><TextField id={`s${k}`} label="বিষয়" name="subject" defaultValue={p?.title} /><TextField id={`p${k}`} label="কেন্দ্র" name="place" defaultValue={p?.centre} /></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextField id={`r${k}`} label="পৌঁছানো" name="reportAt" type="datetime-local" defaultValue={p && toDhakaInput(p.reportAt)} /><TextField id={`b${k}`} label="শুরু" name="startAt" type="datetime-local" defaultValue={p && toDhakaInput(p.startAt)} />
        <TextField id={`e${k}`} label="শেষ" name="endAt" type="datetime-local" defaultValue={p && toDhakaInput(p.endAt)} /><TextField id={`x${k}`} label="অনুমোদিত বাড়তি মিনিট" name="extra" inputMode="numeric" defaultValue={p ? toBangla(p.extra) : "০"} />
      </div>
    </>
  );
}

export default async function Calendar() {
  const actor = await pageActor("/calendar", "candidate");
  const db = await getDb();
  const now = new Date();
  const [all, legs, more] = await Promise.all([timetable(db, actor), listJourneys(db, actor), addablePapers(db, actor)]);
  const papers = all.filter((p) => p.endAt > now);
  const gaps = checkGaps(papers, legs.filter((l) => l.chosen));
  const news = new Map(await Promise.all(papers.filter((p) => !p.own && p.seen !== p.revision).map(async (p) => {
    const h = await paperHistory(db, p.paperId!);
    return [p.key, { before: h.find((v) => v.revision === p.seen)!, after: h[0]! }] as const;
  })));
  const days = [...new Set(papers.map((p) => dhakaDay(p.reportAt)))];
  return (
    <div className="wrap py-9">
      <PageHead who="materials" title="পরীক্ষার সময়সূচি" aside={papers.length > 0 && <div className="flex flex-wrap gap-2"><Link href="/journey" className="btn btn-line btn-small">যাতায়াত</Link><Link href="/calendar/print" className="btn btn-line btn-small"><Printer aria-hidden className="size-4" />ছাপার জন্য</Link></div>}>অফিসের সর্বশেষ বিজ্ঞপ্তি ধরে হিসাব। অনুমোদিত বাড়তি সময় শেষের সময়ে একবারই যোগ হয়।</PageHead>
      <Beside who="scribe">
      {!papers.length && <Empty title="সামনে কোনো পরীক্ষা নেই"><Link href="/exams" className="link">পরীক্ষা খুঁজে আবেদন করুন</Link></Empty>}
      <div className="grid gap-9">{days.map((d) => (
        <section key={d} aria-labelledby={`d${d}`}><h2 id={`d${d}`} className="mb-3">{showDay(d)}</h2>
          <ol className="grid gap-3">{papers.filter((p) => dhakaDay(p.reportAt) === d).map((p) => {
            const gap = gaps.find((g) => g.to.key === p.key), change = news.get(p.key);
            const [tone, title, text] = gap ? gapText(gap) : ["plain", "", ""] as [Tone, string, string];
            return (
              <li key={p.key} className="grid gap-3">
                {gap && <div className="ms-4 border-s-4 border-dashed border-line ps-4"><Notice tone={tone} title={title}>{text && <p>{text}</p>}{gap.state !== "overlap" && gap.from.centre !== gap.to.centre && <Link className="link" href={`/journey?pair=${encodeURIComponent(`${gap.from.key}|${gap.to.key}`)}#save`}>{gap.state === "unknown" ? "যাতায়াতের হিসাব দিন" : "পথগুলো তুলনা করুন"}</Link>}</Notice></div>}
                <article className="card grid gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-[1.25rem]">{p.title}</h3><p className="text-soft">{p.exam ?? "নিজের যোগ করা"}</p></div>{change && <Badge tone="warn">বিজ্ঞপ্তি বদলেছে</Badge>}</div>
                  <p><strong>{showTime(p.reportAt)}</strong> পৌঁছানো · <strong>{showTime(p.startAt)}</strong> শুরু · <strong>{showTime(finishOf(p))}</strong> শেষ{p.extra > 0 && ` (${toBangla(p.extra)} মিনিট বাড়তি সময়সহ)`}</p>
                  <p>{p.centre}{p.place && `, ${p.place}`}{p.meeting && ` · ${p.meeting}`}</p>
                  {change && <Notice tone="warn" title="যা বদলেছে"><ul>{changedFields(change.before, change.after).map((k) => { const v = (x: string | Date) => (x instanceof Date ? showDayTime(x) : x); return <li key={k}>{PAPER_FIELDS[k]}: <s>{v(change.before[k])}</s> → <strong>{v(change.after[k])}</strong></li>; })}</ul><p>উৎস: {change.after.source}। উপরের সময় ও আগে-পরের হিসাব নতুন তথ্য দিয়ে করা।</p><div className="mt-3"><ActionForm action={seen} small tone="line" submit="দেখেছি" hidden={{ id: p.id }} /></div></Notice>}
                  <div className="flex flex-wrap items-start gap-3">
                    {p.own && <details className="w-full"><summary className="btn btn-line btn-small w-fit">বদলান<span className="sr-only">: {p.title}</span></summary><ActionForm className="mt-4 grid gap-4" action={ownPaper} submit="বদল রাখুন" hidden={{ id: p.id }}><OwnFields p={p} k={p.id} /></ActionForm></details>}
                    <ActionForm action={removePaper} className="" small tone="line" submit={<>সরিয়ে দিন<span className="sr-only">: {p.title}</span></>} hidden={{ id: p.id, own: p.own ? "yes" : "no" }} />
                  </div>
                </article>
              </li>
            );
          })}</ol></section>
      ))}</div>
      <section className="mt-10 grid items-start gap-5 lg:grid-cols-2" aria-label="পরীক্ষা যোগ">
        {more.length > 0 && <div className="card grid gap-4"><h2>আবেদনের বিষয় ফিরিয়ে আনুন</h2><ActionForm action={addPaper} submit="যোগ করুন"><SelectField label="বিষয়" name="paper" empty="বেছে নিন" options={Object.fromEntries(more.map((m) => [`${m.id}:${m.entryId}`, `${m.subject}, ${m.exam}`]))} /></ActionForm></div>}
        <details className="card lg:col-span-2"><summary className="font-bold">তালিকায় নেই এমন পরীক্ষা যোগ করুন</summary><ActionForm className="mt-4 grid gap-4" action={ownPaper} submit="সময়সূচিতে রাখুন" resetOnOk><OwnFields k="new" /></ActionForm></details>
      </section>
      </Beside>
    </div>
  );
}
