import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/form";
import { SelectField, TextField } from "@/components/fields";
import { Badge, Empty, Facts, Notice, PageHead } from "@/components/ui";
import { showDay, showDayTime, toBangla, toDhakaInput } from "@/domain/format";
import { currentCapacity } from "@/domain/match";
import { CAPACITIES, DECLINE_REASONS, LANGUAGES, NEEDS, STUDENT_LEVELS } from "@/domain/options";
import { reply } from "@/server/actions/staff";
import { capacity } from "@/server/actions/support";
import { pageActor } from "@/server/auth";
import { listServices } from "@/server/catalogue";
import { getDb } from "@/server/db";
import { listInbox } from "@/server/requests";

export const metadata: Metadata = { title: "অনুরোধের তালিকা" };

export default async function Inbox({ searchParams }: { searchParams: Promise<{ id?: string; done?: string }> }) {
  const actor = await pageActor("/inbox", "staff");
  const { id, done } = await searchParams;
  const now = new Date();
  const db = await getDb();
  const items = await listInbox(db, actor, now);
  const ours = (await listServices(db)).filter((s) => s.branchId === actor.branchId);
  const open = items.find((i) => i.id === id) ?? items.find((i) => i.status === "sent") ?? items[0];
  const { scribe_unavailable, ...general } = DECLINE_REASONS;
  const waiting = items.filter((i) => i.status === "sent").length;
  return (
    <div className="wrap py-9">
      <PageHead who="teacher" title="অনুরোধের তালিকা">{actor.alias} · উত্তর বাকি {toBangla(waiting)}টি। পরিবার যতটুকু দেখাতে সম্মতি দিয়েছে, শুধু ততটুকুই এখানে আসে।</PageHead>
      {done && <div className="mb-5" role="status"><Notice tone="good" title={done === "visit" ? "সাক্ষাতের সময় পরিবারের কাছে পৌঁছেছে।" : "উত্তর পৌঁছেছে। পরিবার এখন অন্য প্রতিষ্ঠান বাছতে পারবে।"} /></div>}
      {id && !items.some((i) => i.id === id) && <div className="mb-5"><Notice tone="warn" title="অনুরোধটি আর খোলা নেই"><p>পরিবার অনুমতি তুলে নিয়ে থাকতে পারে, অথবা উত্তর দেওয়া হয়ে গেছে।</p></Notice></div>}
      {!open ? <Empty title="এখন কোনো অনুরোধ নেই"><p>কোনো পরিবার সম্মতি দিয়ে পাঠালে এখানে আসবে।</p></Empty> : (
        <div className="grid items-start gap-6 lg:grid-cols-[20rem_1fr]">
          <ul className="grid gap-2">
            {items.map((i) => (
              <li key={i.id}><Link href={`/inbox?id=${i.id}#open`} aria-current={i.id === open.id ? "true" : undefined} className={`grid gap-1 rounded-xl border p-3.5 hover:border-teal ${i.id === open.id ? "border-teal bg-mint" : "border-line bg-card"}`}>
                <span className="font-bold">{i.serviceTitle}</span><span className="text-[.93rem]">নম্বর {i.reference}</span>
                <span>{i.status === "offered" ? <Badge tone="good">সময় দেওয়া হয়েছে</Badge> : i.late ? <Badge tone="bad">উত্তরের সময় পেরিয়েছে</Badge> : <Badge tone="warn">{showDayTime(i.dueAt)}-এর মধ্যে</Badge>}</span>
              </Link></li>
            ))}
          </ul>
          <section id="open" className="card grid scroll-mt-4 gap-5" aria-labelledby="req">
            <h2 id="req">{open.serviceTitle}</h2>
            <Facts rows={[
              ["নম্বর", open.reference], ["পাঠানো হয়েছে", showDayTime(open.sentAt)], ["বয়সের পরিসর", open.shared.ageBand ?? ""],
              ["প্রয়োজনীয় সুবিধা", open.shared.needs?.map((n) => NEEDS[n]).join(", ") || "কোনোটি বলা হয়নি"],
              ...(open.kind === "scribe" ? [["পরীক্ষার তারিখ", showDay(open.shared.examOn!)], ["শ্রেণি", STUDENT_LEVELS[open.shared.level!]], ["লেখার ভাষা", LANGUAGES[open.shared.language!]], ["পছন্দের শ্রুতিলেখক", open.shared.scribe ?? "স্কুল খুঁজে দেবে"]] as [string, string][] : []),
            ]} />
            <p className="text-soft">নাম, ফোন, বাজেট বা অন্য প্রতিষ্ঠানের উত্তর এখানে দেখানো হয় না।</p>
            {open.status === "offered" ? <Notice tone="good" title={`সাক্ষাৎ ${showDayTime(open.visitAt!)}`}><p>সেবা শুরু হয়েছে কি না তা পরিবার নিশ্চিত করবে।</p></Notice> : (
              <div className="grid gap-6 border-t border-line pt-5 md:grid-cols-2" key={open.id}>
                <div><h3 className="mb-3">সাক্ষাতের সময় দিন</h3>
                  <ActionForm action={reply} submit="সময় পাঠান" hidden={{ referralId: open.id, version: open.version, kind: "visit" }}>
                    <TextField label="তারিখ ও সময়" name="visitAt" type="datetime-local" min={toDhakaInput(now)} hint="বাংলাদেশ সময়" />
                  </ActionForm></div>
                <div><h3 className="mb-3">সহায়তা সম্ভব নয়</h3>
                  <ActionForm action={reply} submit="কারণসহ জানান" tone="line" hidden={{ referralId: open.id, version: open.version, kind: "decline" }}>
                    <SelectField label="কারণ" name="reason" empty="বেছে নিন" options={open.kind === "scribe" ? { scribe_unavailable, ...general } : general} hint="“আসন পূর্ণ” বাছলে এই সেবায় নতুন অনুরোধ বন্ধ হবে" />
                  </ActionForm></div>
              </div>
            )}
          </section>
        </div>
      )}
      <section className="mt-10 grid gap-3" aria-labelledby="seats"><h2 id="seats">আমাদের সেবা ও আসন</h2>
        <p className="text-soft">সাত দিনের বেশি পুরোনো হলে পরিবার “জানা নেই” দেখে, আর নতুন অনুরোধ পাঠাতে পারে না।</p>
        <ul className="grid gap-3 md:grid-cols-2">{ours.map((s) => (
          <li key={s.id} className="card grid gap-3"><div><h3>{s.title}</h3><p className="text-soft">{CAPACITIES[currentCapacity(s, now)]}, {showDay(s.capacityAt)}-এর তথ্য</p></div>
            <ActionForm action={capacity} submit="আসন হালনাগাদ করুন" tone="line" small hidden={{ serviceId: s.id }}><SelectField id={`c-${s.id}`} label="এখন অবস্থা" name="capacity" options={CAPACITIES} defaultValue={s.capacity} /></ActionForm></li>
        ))}</ul>
      </section>
    </div>
  );
}
