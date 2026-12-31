import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntryTabs } from "@/components/entry-tabs";
import { Badge, Empty, Notice, PageHead } from "@/components/ui";
import { showDay, showDayTime } from "@/domain/format";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { getEntry, listCentres, timetable } from "@/server/exams";
import { isId, orMissing } from "@/server/form";

export const metadata: Metadata = { title: "কেন্দ্র ও পরীক্ষার দিন" };

export default async function Day({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await pageActor(`/entries/${id}/day`, "candidate");
  if (!isId(id)) notFound();
  const db = await getDb();
  const e = await orMissing(getEntry(db, actor, id));
  const [papers, centres] = await Promise.all([timetable(db, actor), listCentres(db)]);
  const mine = papers.filter((p) => p.entryId === id);
  return (
    <div className="wrap max-w-4xl py-9">
      <PageHead title="কেন্দ্র ও পরীক্ষার দিন">{e.exam}</PageHead>
      <EntryTabs id={id} now="/day" />
      <div className="grid gap-5">{mine.map((p) => {
        const c = centres.find((x) => x.id === p.centreId)!;
        const parts = [["কোন গেট", c.gate], ["কক্ষ পর্যন্ত পথ", c.path], ["ঢালু পথ", c.ramp], ["শৌচাগার", c.toilet]] as const;
        return (
          <section key={p.id} className="card grid gap-4"><div><h2>{p.title}</h2><p>{showDayTime(p.reportAt)}-এর মধ্যে পৌঁছান · {c.name}, {p.place} · দেখা করার জায়গা: {p.meeting || "এখনো জানানো হয়নি"}</p></div>
            <ul className="grid gap-3 sm:grid-cols-2">{parts.map(([label, text]) => <li key={label} className="border-t border-line pt-2"><p className="flex flex-wrap items-center justify-between gap-2"><strong>{label}</strong><Badge tone={text ? "good" : "warn"}>{text ? "দেখা হয়েছে" : "জানা নেই"}</Badge></p><p className={text ? "" : "text-soft"}>{text ?? "কেউ দেখে আসেনি। অফিসে আগে জেনে নিন।"}</p></li>)}</ul>
            <p className="text-[.93rem] text-soft">{c.checkedOn ? `কেন্দ্র দেখা হয়েছে ${showDay(c.checkedOn)}` : "এই কেন্দ্র এখনো কেউ দেখেনি"}</p></section>
        );
      })}</div>
      {!mine.length && <Empty title="সময়সূচিতে এই পরীক্ষার কোনো বিষয় নেই" />}
      <div className="mt-6"><Notice><p>যা জানা নেই তা অনুমান করে লেখা হয়নি। পারলে পরীক্ষার আগের দিন একবার ঘুরে আসুন।</p></Notice></div>
    </div>
  );
}
