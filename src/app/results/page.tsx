import type { Metadata } from "next";
import Link from "next/link";
import { SelectField, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Empty, Notice, PageHead } from "@/components/ui";
import { OUTCOMES } from "@/domain/day";
import { dhakaDay, showDay } from "@/domain/format";
import { next, result } from "@/server/actions/day";
import { finishedExams } from "@/server/after";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "ফল ও পুনর্বিবেচনা" };

export default async function Results() {
  const actor = await pageActor("/results", "candidate");
  const now = new Date(), today = dhakaDay(now);
  const rows = await finishedExams(await getDb(), actor, now);
  return (
    <div className="wrap py-9">
      <PageHead who="reentry" title="ফল ও পুনর্বিবেচনা" aside={<Link href="/next" className="btn btn-line">পরের ধাপ</Link>}>ফল প্রকাশ করে শুধু পরীক্ষার কর্তৃপক্ষ। এই অ্যাপ ফল জানে না।</PageHead>
      {!rows.length && <Empty title="শেষ হওয়া কোনো পরীক্ষা নেই"><p>পরীক্ষা শেষ হলে এখানে আসবে।</p></Empty>}
      <div className="grid gap-7">{rows.map((r) => {
        const open = r.recheckUntil && r.recheckUntil >= today;
        return (
          <article key={r.entryId} className="card grid gap-6"><div><h2>{r.exam}</h2><p className="text-soft">{r.papers.join(", ")} · শেষ হয়েছে {showDay(r.ended)}</p></div>
            <div className="grid items-start gap-7 md:grid-cols-2">
              <section className="grid gap-3"><h3>কর্তৃপক্ষের ফল</h3><p>{r.authority}: {r.resultOn ? `${showDay(r.resultOn)} ${r.resultOn <= today ? "প্রকাশ করেছে" : "প্রকাশ করবে"}` : "তারিখ জানায়নি"}।</p>
                <p>আসল এসএসসি ও এইচএসসির ফল দেখার সরকারি পেজ: <a className="link" href="http://www.educationboardresults.gov.bd/" target="_blank" rel="noreferrer">educationboardresults.gov.bd</a>। এই নমুনা পরীক্ষা সেখানে নেই।</p></section>
              <section className="grid gap-3"><div className="flex flex-wrap items-center gap-2"><h3>আমি যা লিখেছি</h3><Badge tone="warn">নিজের দেওয়া তথ্য, যাচাই করা নয়</Badge></div>
                <ActionForm action={result} small submit="শুধু আমার জন্য রাখুন" hidden={{ entryId: r.entryId }}><SelectField id={`o${r.entryId}`} label="ফল" name="outcome" empty="বেছে নিন" options={OUTCOMES} defaultValue={r.outcome ?? ""} /><TextField id={`n${r.entryId}`} label="মনে রাখার মতো কিছু" name="note" defaultValue={r.note ?? ""} hint="অফিস, স্কুল বা শ্রুতিলেখক এটি দেখেন না" /></ActionForm>
                {r.outcome && <ActionForm action={result} small tone="line" submit="মুছে ফেলুন" hidden={{ entryId: r.entryId, drop: "yes" }} />}</section>
            </div>
            <div className="grid items-stretch gap-4 md:grid-cols-2">
              <section className="grid content-start gap-3 rounded-xl bg-paper p-5"><h3>নম্বর ঠিক মনে হচ্ছে না</h3><p>খাতা পুনর্নিরীক্ষার আবেদন যায় <strong>{r.authority}</strong>-এর কাছে।</p>
                {r.recheckUntil ? <p>শেষ দিন <strong>{showDay(r.recheckUntil)}</strong>{!open && ", পেরিয়ে গেছে"}।</p> : <p>শেষ দিন জানা নেই। কর্তৃপক্ষের কাছে জেনে নিন।</p>}
                {open && <ActionForm action={next} small tone="line" submit="পরের ধাপে মনে করিয়ে দিন" hidden={{ kind: "recheck", title: `${r.exam}: পুনর্নিরীক্ষার আবেদন`, due: r.recheckUntil! }} />}</section>
              <section className="grid content-start gap-3 rounded-xl bg-paper p-5"><h3>পরীক্ষায় সহায়তা পাইনি</h3><p>এটি নম্বরের বিষয় নয়, অধিকারের। যে কর্মকর্তা আপনার আবেদন দেখেছেন তিনি নন, <strong>অন্য একজন</strong> দেখবেন।</p><p>উত্তরের সময় সাত দিন।</p><Link className="btn btn-line btn-small w-fit" href={`/help?kind=missed&entry=${r.entryId}`}>অভিযোগ জানান</Link></section>
            </div></article>);
      })}</div>
      <div className="mt-6"><Notice><p>ফল যা-ই হোক, এটি আপনার যোগ্যতার শেষ কথা নয়। <Link className="link" href="/next">সামনে কী করা যায় দেখুন</Link>।</p></Notice></div>
    </div>
  );
}
