import type { Metadata } from "next";
import { ExamList } from "@/components/exam-list";
import { PageHead } from "@/components/ui";
import { dhakaDay } from "@/domain/format";
import { getDb } from "@/server/db";
import { listExams } from "@/server/exams";

export const metadata: Metadata = { title: "পরীক্ষার বিজ্ঞপ্তি" };
export const dynamic = "force-dynamic";

export default async function Exams() {
  const now = new Date(), today = dhakaDay(now);
  const exams = (await listExams(await getDb())).filter((e) => !e.firstPaper || e.firstPaper > now);
  return (
    <div className="wrap py-9">
      <PageHead who="scribe" title="পরীক্ষার বিজ্ঞপ্তি">কোন পরীক্ষা কবে, ফি কত, আবেদন কত দিন খোলা। তালিকায় রাখলে এই ব্রাউজারেই থেকে যায়, অ্যাকাউন্ট লাগে না।</PageHead>
      <ExamList today={today} exams={exams.map((e) => ({ id: e.id, title: e.title, authority: e.authority, area: e.area, applyBy: e.applyBy, fee: e.fee, first: e.firstPaper && dhakaDay(e.firstPaper), revision: e.revision }))} />
    </div>
  );
}
