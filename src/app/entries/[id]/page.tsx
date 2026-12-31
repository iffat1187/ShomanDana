import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import type { ReactNode } from "react";
import { EntryTabs } from "@/components/entry-tabs";
import { SelectField, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Beside, Badge, Notice, PageHead } from "@/components/ui";
import { DOCUMENTS, ENTRY_STATES, FORMATS, PAPER_FIELDS, STEPS, stepDue, type Step } from "@/domain/exam";
import { showDay, showDayTime, taka, toDhakaInput } from "@/domain/format";
import { LANGUAGES, keysOf } from "@/domain/options";
import { card, choices, documents, fee, reuse, step, submit } from "@/server/actions/exams";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { getEntry, getExam, listAdjustments, listEntries, stepsDone, timetable } from "@/server/exams";
import { isId, orMissing } from "@/server/form";

export const metadata: Metadata = { title: "আমার আবেদন" };

function Part({ id, done, due, children }: { id: Step; done: boolean; due: string; children: ReactNode }) {
  const Icon = done ? CheckCircle2 : Circle;
  return (
    <li id={id} className="card grid scroll-mt-4 gap-4"><div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2.5"><Icon aria-hidden className={`size-7 shrink-0 ${done ? "text-teal" : "text-soft"}`} />{STEPS[id].label}<span className="sr-only">{done ? ", শেষ" : ", বাকি"}</span></h2>
      <p className="text-[.95rem] text-soft">{STEPS[id].owner} · {done ? "শেষ হয়েছে" : `${showDay(due)}-এর মধ্যে`}</p></div>{children}</li>
  );
}

export default async function EntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await pageActor(`/entries/${id}`, "candidate");
  if (!isId(id)) notFound();
  const db = await getDb();
  const e = await orMissing(getEntry(db, actor, id));
  const [adjustments, all, table, exam] = await Promise.all([listAdjustments(db, id), listEntries(db, actor), timetable(db, actor), getExam(db, e.examId)]);
  const papers = table.filter((p) => p.entryId === id);
  const done = stepsDone(e, adjustments, papers);
  const due = (s: Step) => stepDue(s, e.applyBy, papers[0]?.reportAt ?? null);
  const locked = e.state === "submitted" || e.state === "accepted";
  const older = all.filter((o) => o.id !== id && o.at < e.at);
  return (
    <div className="wrap py-9">
      <PageHead who="scribe" title={e.exam} aside={<Badge tone={e.state === "accepted" ? "good" : e.state === "returned" ? "bad" : "warn"}>{ENTRY_STATES[e.state]}</Badge>}>আবেদনের শেষ তারিখ {showDay(e.applyBy)}</PageHead>
      <Beside who="materials">
      <EntryTabs id={id} now="" />
      {e.officeNote && <div className="mb-6"><Notice tone={e.state === "returned" ? "bad" : "good"} title="পরীক্ষা অফিসের কথা"><p>{e.officeNote}</p></Notice></div>}
      {!locked && older.length > 0 && (
        <details className="card mb-6"><summary className="font-bold">আগের আবেদন থেকে পছন্দ আনুন</summary><div className="mt-3 grid gap-3">
          <p>ভাষা, প্রশ্নের ধরন ও চাওয়া সুবিধার তালিকা আসবে। আগের অনুমোদন আসবে না, অফিস নতুন করে দেখবে।</p>
          {older.map((o) => <ActionForm key={o.id} action={reuse} tone="line" submit={`${o.exam} থেকে আনুন`} hidden={{ entryId: id, fromId: o.id }} />)}</div></details>
      )}
      <ol className="grid gap-5">
        <Part id="notice" done={done.notice} due={due("notice")}>
          <p><Link href={`/exams/${e.examId}`} className="link">{exam!.source}</Link> থেকে তারিখ, ফি ও শর্ত পড়ে নিন।</p>
          <ActionForm action={step} tone={done.notice ? "line" : "main"} small submit={done.notice ? "আবার পড়ব" : "পড়েছি"} hidden={{ entryId: id, step: "notice", done: done.notice ? "no" : "yes" }} />
        </Part>
        <Part id="documents" done={done.documents} due={due("documents")}>
          <p className="text-soft">শুধু আছে কি নেই লিখুন। ছবি বা নম্বর এখানে নেওয়া হয় না।</p>
          <ActionForm action={documents} submit="তালিকা রাখুন" tone="line" disabled={locked} hidden={{ entryId: id }}>
            <ul className="grid gap-4">{keysOf(DOCUMENTS).map((d) => (
              <li key={d}><fieldset disabled={locked} className="grid gap-2 border-b border-line pb-4"><legend className="font-medium">{DOCUMENTS[d].label}</legend>
                <div className="flex gap-2">{([["have", "আছে"], ["missing", "নেই"]] as const).map(([v, l]) => <label key={v} className="chip"><input type="radio" name={d} value={v} defaultChecked={e.documents[d] === v} />{l}</label>)}</div>
                {e.documents[d] !== "have" && <p className="text-ask">যা করবেন: {DOCUMENTS[d].fix}।</p>}</fieldset></li>
            ))}</ul>
          </ActionForm>
        </Part>
        <Part id="support" done={done.support} due={due("support")}>
          <p>{adjustments.length ? "চাওয়া সুবিধার অবস্থা আলাদা আলাদা দেখুন।" : "অতিরিক্ত সময়, নিচতলার কক্ষ বা অন্য সুবিধা লাগলে চেয়ে নিন।"}</p>
          <Link className="btn btn-line btn-small justify-self-start" href={`/entries/${id}/support`}>সুবিধার পেজ খুলুন</Link>
          <ActionForm action={choices} submit="পছন্দ রাখুন" tone="line" small disabled={locked} hidden={{ entryId: id }} key={`${e.language}${e.format}`}>
            <div className="grid gap-4 sm:grid-cols-2"><SelectField label="উত্তরের ভাষা" name="language" options={LANGUAGES} defaultValue={e.language} disabled={locked} /><SelectField label="প্রশ্ন কীভাবে চান" name="format" options={FORMATS} defaultValue={e.format} disabled={locked} /></div>
          </ActionForm>
        </Part>
        <Part id="fee" done={done.fee} due={due("fee")}>
          <p>ফি: <strong>{e.fee === null ? "বিজ্ঞপ্তিতে লেখা নেই, অফিসে জেনে নিন" : e.fee === 0 ? "লাগে না" : taka(e.fee)}</strong>। টাকা এখানে দেওয়া যায় না, স্কুলের অফিসে দিন ও রসিদ রাখুন।</p>
          {e.fee !== 0 && <ActionForm action={fee} tone="line" small submit={e.feeReportedAt ? "ফি দেওয়া হয়নি" : "ফি দিয়েছি"} hidden={{ entryId: id, paid: e.feeReportedAt ? "no" : "yes" }} />}
          {e.feeReportedAt && <Notice tone={locked ? "good" : "warn"}><p>আপনি {showDay(e.feeReportedAt)} তারিখে জানিয়েছেন ফি দেওয়া হয়েছে। {locked ? "" : "ফি দিলেই আবেদন জমা হয় না।"}</p></Notice>}
        </Part>
        <Part id="submit" done={done.submit} due={due("submit")}>
          {locked ? <p>আবেদন পরীক্ষা অফিসে আছে। বদলাতে হলে সহায়তা ডেস্কে কথা বলুন।</p> : <><p>কাগজপত্র ঠিক থাকলে জমা দিন। এটি নমুনা, কোনো বাস্তব বোর্ডে যায় না।</p><ActionForm action={submit} submit="আবেদন জমা দিন" hidden={{ entryId: id }} /></>}
        </Part>
        <Part id="card" done={done.card} due={due("card")}>
          <p>প্রবেশপত্রে যা লেখা তা দিন। বিজ্ঞপ্তির সঙ্গে না মিললে জানানো হবে, আপনার সময়সূচি বদলাবে না।</p>
          {papers.map((p) => {
            const diff = p.card?.differences;
            const stale = p.card && p.card.revision !== p.revision;
            return (
              <details key={p.id} open={Boolean(stale || diff?.length)} className="border-t border-line pt-3"><summary className="flex flex-wrap items-center gap-2 font-semibold">{p.title}
                {stale ? <Badge tone="warn">বর্তমান বিজ্ঞপ্তির সঙ্গে আবার মেলান</Badge> : diff ? <Badge tone={diff.length ? "bad" : "good"}>{diff.length ? "মিলছে না" : "মিলেছে"}</Badge> : <Badge>মেলানো বাকি</Badge>}
              </summary>
                <div className="mt-3 grid gap-4">
                  {diff && diff.length > 0 && <Notice tone="bad" title="অফিসে জিজ্ঞাসা করুন"><ul>{diff.map((k) => <li key={k}>{PAPER_FIELDS[k]}: বিজ্ঞপ্তিতে <strong>{k === "reportAt" ? showDayTime(p.reportAt) : k === "room" ? p.place.replace("কক্ষ ", "") : p.centre}</strong>, প্রবেশপত্রে <strong>{k === "reportAt" ? showDayTime(p.card!.reportAt) : p.card![k]}</strong></li>)}</ul></Notice>}
                  <ActionForm key={p.revision} action={card} submit="মিলিয়ে দেখুন" tone="line" hidden={{ id: p.id, revision: p.revision! }}>
                    <div className="grid gap-4 sm:grid-cols-3"><TextField id={`c-${p.id}`} label="কেন্দ্র" name="centre" defaultValue={p.card?.centre ?? p.centre} /><TextField id={`r-${p.id}`} label="কক্ষ" name="room" defaultValue={p.card?.room} /><TextField id={`t-${p.id}`} label="পৌঁছানোর সময়" name="reportAt" type="datetime-local" defaultValue={p.card ? toDhakaInput(p.card.reportAt) : undefined} /></div>
                  </ActionForm></div>
              </details>
            );
          })}
          {!papers.length && <p className="text-soft">সময়সূচিতে এই পরীক্ষার কোনো বিষয় নেই।</p>}
          {papers.length > 0 && <p role="status">{done.card ? "সব পত্রের তথ্য মিলেছে।" : "প্রতিটি পত্রের তথ্য বর্তমান বিজ্ঞপ্তির সঙ্গে মিললে এই ধাপ শেষ হবে।"}</p>}
        </Part>
      </ol>
      </Beside>
    </div>
  );
}
