import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { Facts, Notice, PageHead } from "@/components/ui";
import { finishOf } from "@/domain/exam";
import { showDay, showDayTime, showTime, toBangla } from "@/domain/format";
import { LANGUAGES } from "@/domain/options";
import { getAgreement } from "@/server/agreements";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { isId, orMissing } from "@/server/form";

export const metadata: Metadata = { title: "মিলিয়ে নেওয়ার কাগজ" };

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await pageActor(`/agreements/${id}/receipt`, "candidate", "scribe");
  if (!isId(id)) notFound();
  const now = new Date();
  const a = await orMissing(getAgreement(await getDb(), actor, id, now));
  if (!a.doneAt) notFound();
  return (
    <div className="wrap grid gap-6 py-9">
      <PageHead who="scribe" title="মিলিয়ে নেওয়ার কাগজ" aside={<PrintButton />}>{a.exam} · {a.title}</PageHead>
      {a.live ? <Notice tone="good" title="দুজনের উত্তর অফিসের বিজ্ঞপ্তির সঙ্গে মিলেছে"><p>দেখা হয়েছে {showDayTime(now)}।</p></Notice>
        : <Notice tone="bad" title="পুরোনো কাগজ, ব্যবহার করবেন না"><p>এরপর সময়, জায়গা বা মানুষ বদলেছে, বা কেউ বেরিয়ে গেছেন। এখনকার তথ্য সময়সূচিতে দেখুন।</p></Notice>}
      <div className="break-inside-avoid border-2 border-ink p-5"><Facts rows={[["তারিখ", showDay(a.startAt)], ["পৌঁছানো", showTime(a.reportAt)], ["শুরু", showTime(a.startAt)], ["শেষ", `${showTime(finishOf(a))}${a.extra ? `, বাড়তি ${toBangla(a.extra)} মিনিটসহ` : ""}`], ["কেন্দ্র", a.centre], ["কক্ষ", toBangla(a.room)], ["দেখা করার জায়গা", a.meeting], ["লেখার ভাষা", LANGUAGES[a.language]], ["শ্রুতিলেখক", a.scribe], ["বিজ্ঞপ্তি", `সংস্করণ ${toBangla(a.revision)}, ${a.version}`], ["দুজনে নিশ্চিত", showDayTime(a.doneAt)]]} /></div>
      <p className="text-[.93rem]">এই কাগজ প্রমাণ করে শুধু দুজন একই তথ্য জেনেছেন। কেন্দ্রে উপস্থিতির প্রমাণ নয়। কাল্পনিক তথ্য।</p>
      <Link href={`/agreements/${id}`} className="link no-print w-fit">যাচাইয়ে ফিরুন বা বেরিয়ে যান</Link>
    </div>
  );
}
