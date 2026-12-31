import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge, Empty, Facts, PageHead } from "@/components/ui";
import { ENTRY_STATES, STEPS } from "@/domain/exam";
import { dhakaDay, showDay, showDayTime, toBangla } from "@/domain/format";
import { keysOf } from "@/domain/options";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { listAdjustments, listEntries, stepsDone, timetable, todos } from "@/server/exams";

export const metadata: Metadata = { title: "আমার পরীক্ষা" };

export default async function ExamHome() {
  const actor = await pageActor("/exam-home", "candidate");
  const db = await getDb();
  const now = new Date(), today = dhakaDay(now);
  const [tasks, entries, papers] = await Promise.all([todos(db, actor, now), listEntries(db, actor), timetable(db, actor)]);
  const [first, ...rest] = tasks;
  const next = papers.find((p) => p.endAt > now);
  const rows = await Promise.all(entries.map(async (e) => ({ e, done: stepsDone(e, await listAdjustments(db, e.id), papers) })));
  return (
    <div className="wrap py-9">
      <PageHead who="materials" title="আমার পরীক্ষা">{next ? `পরের পরীক্ষা ${next.title}, ${showDayTime(next.startAt)}` : "সময়সূচিতে সামনে কোনো পরীক্ষা নেই"}</PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
        {first ? (
          <section className="card grid gap-4 !border-2 !border-teal" aria-labelledby="first"><p className="font-semibold text-teal">এখন এটি করুন</p>
            <h2 id="first">{first.title}</h2>
            <Facts rows={[["কে করবেন", first.owner], ["শেষ সময়", <span key="d" className={String(first.due) < today ? "font-bold text-rust" : ""}>{showDay(first.due)}{String(first.due) < today ? ", পেরিয়ে গেছে" : ""}</span>], ["আটকে গেলে", first.help]]} />
            <Link href={first.href} className="btn btn-main justify-self-start">শুরু করুন<ArrowRight aria-hidden className="size-5" /></Link>
          </section>
        ) : <Empty title="এখন কোনো কাজ বাকি নেই"><p>নতুন পরীক্ষার জন্য <Link href="/exams" className="link">বিজ্ঞপ্তি দেখুন</Link>।</p></Empty>}
        <section aria-labelledby="then"><h2 id="then" className="mb-3">তারপর</h2>
          {rest.length ? <ol className="grid gap-2">{rest.map((t) => <li key={t.title}><Link href={t.href} className="card flex flex-wrap items-center justify-between gap-2 !py-3 hover:border-teal"><span className="font-medium">{t.title}</span><span className={`text-[.93rem] ${String(t.due) < today ? "font-semibold text-rust" : "text-soft"}`}>{showDay(t.due)}</span></Link></li>)}</ol> : <p className="text-soft">আর কিছু বাকি নেই।</p>}
        </section>
      </div>
      <section className="mt-10" aria-labelledby="mine"><h2 id="mine" className="mb-3">আমার আবেদন</h2>
        <ul className="grid gap-3 md:grid-cols-2">{rows.map(({ e, done }) => (
          <li key={e.id} className="card grid gap-2"><div className="flex flex-wrap items-center justify-between gap-2"><h3><Link className="link" href={`/entries/${e.id}`}>{e.exam}</Link></h3><Badge tone={e.state === "accepted" ? "good" : e.state === "returned" ? "bad" : "warn"}>{ENTRY_STATES[e.state]}</Badge></div>
            <p className="text-soft">{toBangla(keysOf(STEPS).filter((s) => done[s]).length)}/{toBangla(keysOf(STEPS).length)} ধাপ শেষ</p></li>
        ))}</ul>
        {!rows.length && <Empty title="এখনো কোনো আবেদন নেই"><Link href="/exams" className="link">পরীক্ষা খুঁজুন</Link></Empty>}
      </section>
    </div>
  );
}
