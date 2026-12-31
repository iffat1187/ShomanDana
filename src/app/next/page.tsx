import type { Metadata } from "next";
import Link from "next/link";
import { SelectField, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Facts, PageHead } from "@/components/ui";
import { NEXT, OUTCOMES } from "@/domain/day";
import { dhakaDay, showDay, toBangla } from "@/domain/format";
import { LANGUAGES } from "@/domain/options";
import { next, nextDone } from "@/server/actions/day";
import { finishedExams, nextSteps } from "@/server/after";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "পরের ধাপ" };

export default async function Next() {
  const actor = await pageActor("/next", "candidate");
  const db = await getDb();
  const now = new Date(), today = dhakaDay(now);
  const [steps, past] = await Promise.all([nextSteps(db, actor), finishedExams(db, actor, now)]);
  const open = steps.filter((s) => !s.doneAt), done = steps.filter((s) => s.doneAt);
  return (
    <div className="wrap py-9">
      <PageHead who="reentry" title="পরের ধাপ" aside={<Link href="/results" className="btn btn-line">ফল</Link>}>সাক্ষাৎকার, বিষয় বেছে নেওয়া, ভর্তি বা আবার পরীক্ষা, দিনসহ এখানে রাখুন।</PageHead>
      <div className="grid items-start gap-7 lg:grid-cols-[1.2fr_1fr]">
        <section aria-labelledby="todo" className="grid gap-3"><h2 id="todo">সামনে, {toBangla(open.length)}টি</h2>
          {!open.length && <p className="text-soft">এখনো কিছু রাখেননি।</p>}
          <ul className="grid gap-3">{open.map((s) => <li key={s.id} className="card grid gap-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3>{s.title}</h3><p className={s.due < today ? "font-bold text-rust" : "text-soft"}>{showDay(s.due)}{s.due < today && ", পেরিয়ে গেছে"}</p></div><Badge>{NEXT[s.kind]}</Badge></div>
            <div className="flex flex-wrap gap-2"><ActionForm action={nextDone} small submit={<>হয়ে গেছে<span className="sr-only">: {s.title}</span></>} hidden={{ id: s.id }} /><ActionForm action={nextDone} small tone="line" submit={<>সরান<span className="sr-only">: {s.title}</span></>} hidden={{ id: s.id, drop: "yes" }} /></div></li>)}</ul>
          {done.length > 0 && <details><summary className="link w-fit">শেষ করেছেন, {toBangla(done.length)}টি</summary><ul className="mt-2">{done.map((s) => <li key={s.id}>{s.title}, {showDay(s.due)}</li>)}</ul></details>}</section>
        <ActionForm className="card grid gap-4" action={next} submit="মনে রাখুন" resetOnOk><h2>নতুন ধাপ</h2><SelectField label="কী ধরনের" name="kind" empty="বেছে নিন" options={NEXT} /><TextField label="কী করবেন" name="title" /><TextField label="কবে" name="due" type="date" /></ActionForm>
      </div>
      <section aria-labelledby="past" className="mt-10"><h2 id="past" className="mb-1">আগের টার্ম</h2><p className="mb-4 text-soft">নতুন পরীক্ষা দিলেও এগুলো বদলায় না। আবার আবেদনের সময় আগে কী সুবিধা পেয়েছিলেন এখান থেকে দেখুন।</p>
        {!past.length && <p className="text-soft">আগের কোনো পরীক্ষা নেই।</p>}
        <ul className="grid gap-4 md:grid-cols-2">{past.map((p) => <li key={p.entryId} className="card grid gap-3"><h3><Link className="link" href={`/entries/${p.entryId}`}>{p.exam}</Link></h3><Facts rows={[["বিষয়", p.papers.join(", ")], ["শেষ", showDay(p.ended)], ["লেখার ভাষা", LANGUAGES[p.language]], ["বাড়তি সময়", p.extra ? `${toBangla(p.extra)} মিনিট` : "ছিল না"], ["নিজের লেখা ফল", p.outcome ? OUTCOMES[p.outcome] : "লেখা হয়নি"]]} /></li>)}</ul></section>
    </div>
  );
}
