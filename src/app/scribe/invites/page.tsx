import type { Metadata } from "next";
import { AgreementLink } from "@/components/agreement";
import { BookingBadge, DutyFacts } from "@/components/duty";
import { Choices, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Empty, Notice, PageHead } from "@/components/ui";
import { showDay, showDayTime, toBangla } from "@/domain/format";
import { EXERCISES } from "@/domain/pairing";
import { answer, handover, withdraw } from "@/server/actions/scribes";
import { myAgreements } from "@/server/agreements";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { myMeetings, scribeDay } from "@/server/scribes";

export const metadata: Metadata = { title: "আমন্ত্রণ ও দায়িত্ব" };

export default async function Invites() {
  const actor = await pageActor("/scribe/invites", "scribe");
  const db = await getDb();
  const now = new Date();
  const [{ bookings }, meetings, agreements] = await Promise.all([scribeDay(db, actor, now), myMeetings(db, actor, now), myAgreements(db, actor, now)]);
  const waiting = bookings.filter((b) => b.state === "invited" && b.reportAt > now);
  const duties = bookings.filter((b) => (b.state === "accepted" || b.state === "approved") && b.endAt > now);
  const past = bookings.filter((b) => !waiting.includes(b) && !duties.includes(b));
  return (
    <div className="wrap grid gap-11 py-9">
      <section><PageHead who="scribe" title="আমন্ত্রণ ও দায়িত্ব">প্রতিটি পরীক্ষার উত্তর আলাদা। একটিতে রাজি হলে অন্যটি ঠিক হয়ে যায় না।</PageHead>
        <h2 className="mb-4">উত্তর দিন, {toBangla(waiting.length)}টি</h2>
        {!waiting.length && <Empty title="নতুন আমন্ত্রণ নেই"><p>নতুন আমন্ত্রণ এলে এখানে দেখাবে।</p></Empty>}
        <div className="grid items-start gap-5 lg:grid-cols-2">{waiting.map((b) => (
          <article key={b.id} className="card grid gap-4"><div><h3 className="text-[1.25rem]">{b.title}</h3><p className="text-soft">{b.exam}</p></div>
            {b.officeNote && <Notice tone="warn" title="অফিস যা জানিয়েছে"><p>{b.officeNote}</p></Notice>}
            <DutyFacts b={b} />
            <ActionForm action={answer} submit="উত্তর পাঠান" hidden={{ id: b.id, version: b.version }}><Choices legend="এই পুরো সময় থাকতে পারবেন?" name="answer" type="radio" options={{ yes: "হ্যাঁ, পারব", no: "না, পারব না" }} /><TextField id={`n${b.id}`} label="অফিসকে কিছু জানাতে চাইলে" name="note" /></ActionForm>
          </article>
        ))}</div>
      </section>
      <section aria-labelledby="duties"><h2 id="duties" className="mb-4">আমার দায়িত্ব</h2>
        {!duties.length && <p className="text-soft">সামনে কোনো দায়িত্ব নেই।</p>}
        <div className="grid items-start gap-5 lg:grid-cols-2">{duties.map((b) => {
          const m = meetings.find((x) => x.bookingId === b.id);
          return (
            <article key={b.id} className="card grid gap-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-[1.25rem]">{b.title}</h3><p className="text-soft">{b.exam}</p></div><BookingBadge state={b.state} /></div>
              {b.handoverAt && !b.scribeYesAt && <div className="rounded-xl border-2 border-amber p-4"><h4 className="font-bold">আপনি কি এখন প্রধান হবেন?</h4><p className="mb-3">প্রধান শ্রুতিলেখক সরে গেছেন। পরীক্ষার্থী ও আপনি দুজনেই রাজি হলে দায়িত্ব বদলাবে।</p><ActionForm action={handover} small submit="জানান" hidden={{ id: b.id }}><Choices legend="আপনার উত্তর" name="answer" type="radio" options={{ yes: "রাজি", no: "রাজি নই" }} /></ActionForm></div>}
              {b.scribeYesAt && b.handoverAt && <Notice><p>আপনি রাজি হয়েছেন। পরীক্ষার্থীর উত্তর বাকি।</p></Notice>}
              <DutyFacts b={b} />
              {b.state === "approved" && <AgreementLink a={agreements.find((a) => a.bookingId === b.id)} />}
              {m && <Notice title={`অনুশীলন ${showDayTime(m.at)}`}><p>{EXERCISES[m.exercise]}। {m.place}, তত্ত্বাবধানে {m.supervisor}।</p></Notice>}
              <details><summary className="btn btn-line btn-small w-fit">এই দায়িত্ব ছাড়তে চাই</summary>
                <ActionForm className="mt-4 grid gap-4" action={withdraw} tone="risk" submit="শুধু এটি ছাড়ুন" hidden={{ id: b.id, version: b.version }} confirm={`${b.title}, ${showDay(b.reportAt)}: শুধু এই দায়িত্ব ছাড়ছি`}><TextField id={`w${b.id}`} label="কারণ, চাইলে" name="note" hint="শুধু অফিস দেখবে" /></ActionForm></details>
            </article>
          );
        })}</div>
      </section>
      {past.length > 0 && <section aria-labelledby="past"><h2 id="past" className="mb-3">আগের উত্তর</h2><ul className="grid gap-2">{past.map((b) => <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2"><span>{b.title}, {showDay(b.reportAt)}</span><BookingBadge state={b.state} /></li>)}</ul></section>}
    </div>
  );
}
