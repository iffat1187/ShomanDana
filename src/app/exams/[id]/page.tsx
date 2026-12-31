import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eligibility } from "@/components/eligibility";
import { ActionForm } from "@/components/form";
import { Badge, Facts, Notice, PageHead } from "@/components/ui";
import { EXAM_AREAS, PAPER_FIELDS, changedFields, type PaperVersion } from "@/domain/exam";
import { dhakaDay, showDay, showDayTime, showTime, taka, toBangla } from "@/domain/format";
import { start } from "@/server/actions/exams";
import { currentActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { getExam, listEntries, listNotices, listPapers, myQuestions, paperHistory } from "@/server/exams";
import { isId } from "@/server/form";

export const metadata: Metadata = { title: "পরীক্ষার বিস্তারিত" };
const money = (fee: number | null) => (fee === null ? "বিজ্ঞপ্তিতে লেখা নেই" : fee === 0 ? "লাগে না" : taka(fee));
const value = (v: PaperVersion, k: keyof typeof PAPER_FIELDS) => { const x = v[k]; return x instanceof Date ? showDayTime(x) : x; };

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  const e = isId(id) ? await getExam(db, id) : null;
  if (!e) notFound();
  const actor = await currentActor();
  const candidate = actor?.role === "candidate" ? actor : null;
  const [notices, papers, questions, entries] = await Promise.all([listNotices(db, id), listPapers(db, id), candidate ? myQuestions(db, candidate, id) : [], candidate ? listEntries(db, candidate) : []]);
  const histories = await Promise.all(papers.map((p) => paperHistory(db, p.id)));
  const entry = entries.find((x) => x.examId === id);
  const late = e.applyBy < dhakaDay(new Date());
  return (
    <div className="wrap py-9">
      <PageHead who="scribe" title={e.title}>{e.authority} · {EXAM_AREAS[e.area as keyof typeof EXAM_AREAS]}</PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_21rem]">
        <div className="grid gap-6">
          <section className="card grid gap-4"><h2>এখনকার বিজ্ঞপ্তি</h2><p>{e.summary}</p>
            <Facts rows={[["আবেদনের শেষ তারিখ", showDay(e.applyBy)], ["ফি", money(e.fee)], ["উৎস", e.source], ["প্রকাশ", showDay(e.publishedAt)]]} />
            {notices.slice(1).map((n) => (
              <div key={n.revision} className="border-t border-line pt-3"><p className="flex flex-wrap items-center gap-2"><Badge tone="bad">বাতিল হওয়া তারিখ</Badge><s>{showDay(n.applyBy)}</s></p><p className="mt-1 text-[.93rem] text-soft">{n.source}, প্রকাশ {showDay(n.publishedAt)}। এটি আর চলে না।</p></div>
            ))}
          </section>
          <section className="card grid gap-4"><h2>বিষয় ও সময়</h2>
            <ul className="grid gap-4">{papers.map((p, i) => {
              const before = histories[i]![1];
              return (
                <li key={p.id} className="border-b border-line pb-4 last:border-0 last:pb-0"><h3>{p.subject}</h3>
                  <p>{showDay(p.startAt)}, {showTime(p.startAt)} থেকে {showTime(p.endAt)}</p><p className="text-soft">পৌঁছাতে হবে {showTime(p.reportAt)} · {p.centre}, কক্ষ {p.room}</p>
                  {before && <div className="mt-2"><Notice tone="warn" title={`${toBangla(p.revision)} নম্বর সংস্করণে বদলেছে`}><ul>{changedFields(before, p).map((k) => <li key={k}>{PAPER_FIELDS[k]}: <s>{value(before, k)}</s> → <strong>{value(p, k)}</strong></li>)}</ul><p className="text-[.93rem]">উৎস: {p.source}</p></Notice></div>}
                </li>
              );
            })}</ul>
          </section>
          <section className="card grid gap-4"><h2>আমি কি যোগ্য?</h2><p className="text-soft">উত্তরগুলো কোথাও জমা হয় না।</p>
            <Eligibility examId={id} candidate={Boolean(candidate)} />
            {questions.map((q) => <div key={q.id} className="border-t border-line pt-3"><p><strong>আপনার প্রশ্ন:</strong> {q.detail}</p>{q.answer ? <p className="mt-1"><Badge tone={q.verdict === "yes" ? "good" : "bad"}>{q.verdict === "yes" ? "আবেদন করতে পারবেন" : "এই পরীক্ষায় পারবেন না"}</Badge> {q.answer}</p> : <Badge tone="warn">অফিসের উত্তর বাকি</Badge>}</div>)}
          </section>
        </div>
        <aside className="card grid gap-4 lg:sticky lg:top-4"><h2>আবেদন</h2>
          <Badge tone={late ? "bad" : "good"}>{late ? "আবেদনের সময় শেষ" : `খোলা আছে ${showDay(e.applyBy)} পর্যন্ত`}</Badge>
          {entry ? <Link className="btn btn-main" href={`/entries/${entry.id}`}>আমার আবেদন খুলুন</Link>
            : late ? <p>দেরি হলে অফিসে কথা বলুন। এখান থেকে নতুন আবেদন শুরু করা যায় না।</p>
            : candidate ? <ActionForm action={start} submit="আবেদন শুরু করুন" hidden={{ examId: id }} />
            : !actor && <Link className="btn btn-main" href={`/login?next=/exams/${id}`}>পরীক্ষার্থী হিসেবে প্রবেশ করুন</Link>}
          <Link href="/exams" className="link">সব পরীক্ষা</Link>
        </aside>
      </div>
    </div>
  );
}
