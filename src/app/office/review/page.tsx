import type { Metadata } from "next";
import Link from "next/link";
import { ScribeDesk, needsOffice } from "@/components/scribe-desk";
import { OfficeHelp, OfficeWeek, Shortage } from "@/components/office-week";
import { SelectField, TextArea, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Empty, Notice, PageHead } from "@/components/ui";
import { ADJUSTMENTS, FORMATS, PAPER_FIELDS, changedFields } from "@/domain/exam";
import { showDayTime, toBangla, toDhakaInput } from "@/domain/format";
import { LANGUAGES, keysOf } from "@/domain/options";
import { answerQuestion, decideAdjustment, decideEntry, revise } from "@/server/actions/exams";
import { officeAgreements } from "@/server/agreements";
import { pageActor } from "@/server/auth";
import { officeHelp, officeWeek, shortage } from "@/server/day";
import { getDb } from "@/server/db";
import { listCentres, officeQueue } from "@/server/exams";
import { bookingHistory, scribeDesk } from "@/server/scribes";

export const metadata: Metadata = { title: "পরীক্ষা অফিসের কাজ" };

const TABS = { entries: "আবেদন ও সুবিধা", scribes: "শ্রুতিলেখক", week: "সাত দিন", help: "সাহায্য", notices: "বিজ্ঞপ্তি ও সংশোধন", gap: "ঘাটতি" } as const;
type Tab = keyof typeof TABS;

export default async function Office({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const asked = (await searchParams).tab ?? "";
  const tab: Tab = Object.hasOwn(TABS, asked) ? (asked as Tab) : "entries";
  const actor = await pageActor("/office/review", "officer");
  const db = await getDb();
  const now = new Date();
  const [{ entries, questions, papers }, centres, cases, week, helps] = await Promise.all([officeQueue(db, actor, now), listCentres(db), scribeDesk(db, actor, now), officeWeek(db, actor, now), officeHelp(db, actor)]);
  const count: Record<Tab, number> = { entries: entries.length + questions.length, scribes: cases.filter(needsOffice).length, week: week.filter((p) => p.missing.some((m) => m.office)).length, help: helps.length, notices: 0, gap: 0 };
  const places = Object.fromEntries(centres.map((c) => [c.id, c.name]));
  const show = (v: string | Date) => (v instanceof Date ? showDayTime(v) : v || "জানানো হয়নি");
  return (
    <div className="wrap grid gap-10 py-9">
      <div><PageHead who="teacher" title="পরীক্ষা অফিসের কাজ">{actor.alias} · শুধু আপনার দায়িত্বের পরীক্ষা এখানে আসে। পরীক্ষার্থীর নাম দেখানো হয় না।</PageHead>
        <nav aria-label="অফিসের কাজের ভাগ" className="flex flex-wrap gap-2">{keysOf(TABS).map((k) => <Link key={k} href={`/office/review?tab=${k}`} aria-current={k === tab ? "page" : undefined} className={`btn btn-small ${k === tab ? "btn-main" : "btn-line"}`}>{TABS[k]}{count[k] > 0 && ` (${toBangla(count[k])})`}</Link>)}</nav></div>
      {tab === "entries" && <><section>
        <h2 className="mb-4">আবেদন ও সুবিধা, {toBangla(entries.length)}টি</h2>
        {!entries.length && <Empty title="কোনো সিদ্ধান্ত বাকি নেই" />}
        <div className="grid items-start gap-5 lg:grid-cols-2">{entries.map((e) => (
          <article key={e.id} className="card grid gap-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3>আবেদন {e.reference}</h3><Badge tone={e.state === "submitted" ? "warn" : "plain"}>{e.state === "submitted" ? "জমা পড়েছে" : e.state === "accepted" ? "গ্রহণ করা" : "এখনো খসড়া"}</Badge></div>
            <p className="text-soft">{e.exam} · {LANGUAGES[e.language]} · {FORMATS[e.format]} · ফি {e.feeReported ? "দেওয়া হয়েছে বলে জানিয়েছে, রসিদ মেলান" : "জানানো হয়নি"}</p>
            {e.adjustments.map((a) => a.state === "asked" ? (
              <ActionForm key={a.kind} action={decideAdjustment} small submit={<>সিদ্ধান্ত দিন<span className="sr-only">: {ADJUSTMENTS[a.kind].label}</span></>} hidden={{ entryId: e.id, kind: a.kind }} className="grid gap-3 rounded-xl border border-line p-4">
                <p className="font-bold">{ADJUSTMENTS[a.kind].label}</p>
                <div className="grid gap-3 sm:grid-cols-2"><SelectField id={`s${e.id}${a.kind}`} label="সিদ্ধান্ত" name="state" options={{ approved: "অনুমোদন", declined: "অনুমোদন নয়" }} />{a.kind === "extra_time" && <TextField id={`m${e.id}`} label="কত মিনিট" name="minutes" inputMode="numeric" />}</div>
                <TextField id={`a${e.id}${a.kind}`} label="কারণ বা নির্দেশ" name="answer" />
              </ActionForm>
            ) : <p key={a.kind}><Badge tone={a.state === "approved" ? "good" : "bad"}>{ADJUSTMENTS[a.kind].label}: {a.state === "approved" ? `অনুমোদিত${a.minutes ? `, ${toBangla(a.minutes)} মিনিট` : ""}` : "নয়"}</Badge></p>)}
            {e.state === "submitted" && <ActionForm action={decideEntry} submit="আবেদনের সিদ্ধান্ত রাখুন" hidden={{ entryId: e.id, version: e.version }} className="grid gap-3 border-t border-line pt-4"><SelectField id={`d${e.id}`} label="আবেদন" name="state" empty="বেছে নিন" options={{ accepted: "গ্রহণ করা হলো", returned: "ঠিক করতে ফেরত" }} /><TextArea id={`n${e.id}`} label="পরীক্ষার্থীকে যা জানাবেন" name="note" rows={2} /></ActionForm>}
          </article>
        ))}</div>
      </section>
      {questions.length > 0 && <section aria-labelledby="q"><h2 id="q" className="mb-4">যোগ্যতার প্রশ্ন</h2><div className="grid items-start gap-5 lg:grid-cols-2">{questions.map((q) => (
        <article key={q.id} className="card grid gap-3"><h3>{q.exam}</h3>{q.missing.length > 0 && <p><Badge tone="warn">বিজ্ঞপ্তিতে নেই: {q.missing.join(", ")}</Badge></p>}<blockquote className="border-s-4 border-amber ps-4">{q.detail}</blockquote>
          <ActionForm action={answerQuestion} submit="উত্তর পাঠান" hidden={{ id: q.id }}><SelectField id={`v${q.id}`} label="আবেদন করতে পারবে?" name="verdict" empty="বেছে নিন" options={{ yes: "পারবে", no: "পারবে না" }} /><TextArea id={`w${q.id}`} label="কারণ" name="answer" rows={2} /></ActionForm></article>
      ))}</div></section>}</>}
      {tab === "scribes" && <ScribeDesk cases={cases} agreements={await officeAgreements(db, actor, now)} history={await bookingHistory(db, actor)} />}
      {tab === "week" && <OfficeWeek papers={week} />}
      {tab === "help" && <OfficeHelp cases={helps} now={now} />}
      {tab === "gap" && <Shortage {...await shortage(db, actor)} />}
      {tab === "notices" && <section aria-labelledby="papers"><h2 id="papers" className="mb-1">বিজ্ঞপ্তি ও সংশোধন</h2><p className="mb-4 text-soft">নতুন সংস্করণ দিলে পুরোনোটি থেকে যায়। শুধু ওই বিষয়ের পরীক্ষার্থীরা বদল দেখে।</p>
        <ul className="grid gap-4">{papers.map((p) => (
          <li key={p.id} className="card grid gap-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3>{p.subject}</h3><p className="text-soft">{p.exam}</p></div><Badge>সংস্করণ {toBangla(p.revision)}</Badge></div>
            <p>{showDayTime(p.reportAt)} · {p.centre}, কক্ষ {p.room}</p>
            {p.history.slice(0, -1).map((after, i) => { const before = p.history[i + 1]!; return (
              <Notice key={after.revision} tone="warn" title={`সংস্করণ ${toBangla(before.revision)} থেকে ${toBangla(after.revision)}`}><div className="overflow-x-auto"><table className="table"><thead><tr><th scope="col">তথ্য</th><th scope="col">আগে</th><th scope="col">এখন</th></tr></thead><tbody>{changedFields(before, after).map((k) => <tr key={k}><td>{PAPER_FIELDS[k]}</td><td><s>{show(before[k])}</s></td><td><strong>{show(after[k])}</strong></td></tr>)}</tbody></table></div><p className="text-[.93rem]">নতুন উৎস: {after.source} · আগের উৎস: {before.source}</p></Notice>
            ); })}
            <details><summary className="btn btn-line btn-small w-fit">সংশোধন দিন<span className="sr-only">: {p.subject}</span></summary>
              <ActionForm key={p.revision} className="mt-4 grid gap-4" action={revise} submit="নতুন সংস্করণ প্রকাশ করুন" hidden={{ paperId: p.id, version: p.revision }}>
                <div className="grid gap-4 md:grid-cols-3"><SelectField id={`c${p.id}`} label="কেন্দ্র" name="centreId" options={places} defaultValue={p.centreId} /><TextField id={`r${p.id}`} label="কক্ষ" name="room" defaultValue={p.room} /><TextField id={`g${p.id}`} label="দেখা করার জায়গা" name="meeting" hint="ঠিক না হলে খালি রাখুন" defaultValue={p.meeting} />
                  <TextField id={`x${p.id}`} label="পৌঁছানো" name="reportAt" type="datetime-local" defaultValue={toDhakaInput(p.reportAt)} /><TextField id={`y${p.id}`} label="শুরু" name="startAt" type="datetime-local" defaultValue={toDhakaInput(p.startAt)} /><TextField id={`z${p.id}`} label="শেষ" name="endAt" type="datetime-local" defaultValue={toDhakaInput(p.endAt)} /></div>
                <TextField id={`o${p.id}`} label="উৎস বা সংশোধনীর নম্বর" name="source" />
              </ActionForm></details></li>
        ))}</ul></section>}
    </div>
  );
}
