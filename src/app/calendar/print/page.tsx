import type { Metadata } from "next";
import { PrintButton } from "@/components/print-button";
import { Notice, PageHead } from "@/components/ui";
import { finishOf } from "@/domain/exam";
import { showDay, showDayTime, showTime, toBangla } from "@/domain/format";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { timetable } from "@/server/exams";

export const metadata: Metadata = { title: "ছাপার সময়সূচি" };

export default async function PrintCalendar() {
  const actor = await pageActor("/calendar/print", "candidate");
  const now = new Date();
  const papers = (await timetable(await getDb(), actor)).filter((p) => p.endAt > now);
  return (
    <div className="wrap py-9">
      <PageHead who="materials" title="আমার পরীক্ষার সময়সূচি" aside={<PrintButton />}>{actor.alias} · তৈরি {showDayTime(now)}</PageHead>
      <Notice tone="warn" title="পরীক্ষার আগের দিন আবার মিলিয়ে নিন"><p>এই কাগজ {showDayTime(now)} সময়ের তথ্য। এরপর বিজ্ঞপ্তি বদলালে কাগজ নিজে বদলাবে না।</p></Notice>
      <ol className="mt-6 grid gap-4">{papers.map((p) => (
        <li key={p.key} className="break-inside-avoid border-2 border-ink p-4"><h2>{p.title}</h2><p className="text-[1.15rem] font-bold">{showDay(p.reportAt)}</p>
          <p>পৌঁছানো {showTime(p.reportAt)} · শুরু {showTime(p.startAt)} · শেষ {showTime(finishOf(p))}{p.extra > 0 && ` (বাড়তি ${toBangla(p.extra)} মিনিটসহ)`}</p>
          <p><strong>কেন্দ্র:</strong> {p.centre}{p.place && `, ${p.place}`}</p>{p.meeting && <p><strong>দেখা করার জায়গা:</strong> {p.meeting}</p>}
          <p className="text-[.93rem]">{p.own ? "নিজের যোগ করা, অফিসের বিজ্ঞপ্তি নয়" : `বিজ্ঞপ্তির সংস্করণ ${toBangla(p.revision!)}`}</p></li>
      ))}</ol>
      <p className="mt-6"><strong>সহায়তা:</strong> পরীক্ষা অফিসের সহায়তা ডেস্ক (কাল্পনিক), রবি থেকে বৃহস্পতি, সকাল ৯টা থেকে বিকেল ৪টা। কাল্পনিক তথ্য, বাস্তব পরীক্ষায় ব্যবহার করবেন না।</p>
    </div>
  );
}
