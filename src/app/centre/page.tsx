import type { Metadata } from "next";
import { ActionForm } from "@/components/form";
import { Badge, Empty, Notice, PageHead } from "@/components/ui";
import { finishOf } from "@/domain/exam";
import { showDay, showDayTime, showTime, toBangla } from "@/domain/format";
import { PAIR_ROLES } from "@/domain/pairing";
import { centreReport, checkIn, seeNote, undoCheckIn } from "@/server/actions/day";
import { pageActor } from "@/server/auth";
import { centreDesk, type Roster } from "@/server/day";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "কেন্দ্রের তালিকা" };

export default async function Centre() {
  const actor = await pageActor("/centre", "centre");
  const { centre, today, coming } = await centreDesk(await getDb(), actor, new Date());
  const missing = today.filter((r) => r.helpMissing || r.reported).length;
  return (
    <div className="wrap grid gap-10 py-9">
      <section><PageHead who="teacher" title={`আজকের তালিকা, ${toBangla(today.length)}জন`}>{centre}। যাঁর সহায়তা আসেনি তিনি আগে। নাম দেখানো হয় না, আবেদনের নম্বর দিয়ে মেলান।</PageHead>
        {!today.length && <Empty title="আজ এই কেন্দ্রে কোনো পরীক্ষা নেই" />}
        {missing > 0 && <div className="mb-5"><Notice tone="bad" title={`${toBangla(missing)}জনের সহায়তা এখনো নেই`}><p>আগে তাঁদের দেখুন। শ্রুতিলেখক বদলের সিদ্ধান্ত অফিসের।</p></Notice></div>}
        <div className="grid items-start gap-5 lg:grid-cols-2">{today.map((r) => <Person key={r.key} r={r} />)}</div>
      </section>
      <section aria-labelledby="next"><h2 id="next" className="mb-4">সামনের সাত দিন</h2>
        {!coming.length && <p className="text-soft">আর কোনো পরীক্ষা নেই।</p>}
        <ul className="grid gap-4 lg:grid-cols-2">{coming.map((r) => <li key={r.key} className="card grid gap-3"><div><h3>আবেদন {r.reference}</h3><p className="text-soft">{r.title}, {showDay(r.reportAt)}, {showTime(r.reportAt)} · {r.place}</p></div><OfficeNote r={r} /></li>)}</ul>
      </section>
    </div>
  );
}

function OfficeNote({ r }: { r: Roster }) {
  if (!r.note) return <p className="text-soft">অফিসের লিখিত নোটিশ আসেনি।</p>;
  return (
    <div className="grid gap-2"><p className="font-bold">যা তৈরি রাখতে হবে</p>
      {r.note.content.length ? <ul className="list-disc ps-6">{r.note.content.map((c) => <li key={c}>{c}</li>)}</ul> : <p>আলাদা কিছু লাগবে না।</p>}
      <p className="text-[.93rem] text-soft">অফিসের নোটিশ, {showDayTime(r.note.sentAt)}</p>
      {r.note.seenAt ? <p><Badge tone="good">দেখা হয়েছে</Badge></p> : <ActionForm action={seeNote} small tone="line" submit={<>দেখেছি, তৈরি রাখব<span className="sr-only">: {r.reference}</span></>} hidden={{ id: r.key }} />}</div>
  );
}

function Person({ r }: { r: Roster }) {
  const rows = [{ key: "c", who: "পরীক্ষার্থী", bookingId: "", at: r.candidateAt }, ...r.people.map((p) => ({ key: p.id, who: `${PAIR_ROLES[p.role]} শ্রুতিলেখক ${p.code}`, bookingId: p.id, at: p.arrived }))];
  return (
    <article className={`card grid gap-4 ${r.helpMissing || r.reported ? "!border-2 !border-rust" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="text-[1.2rem]">আবেদন {r.reference}</h2><p className="text-soft">{r.title} · {showTime(r.reportAt)} থেকে {showTime(finishOf(r))} · {r.place}</p></div>
        <Badge tone={r.helpMissing || r.reported ? "bad" : r.candidateAt ? "good" : "plain"}>{r.reported ? "সাহায্য চেয়েছেন" : r.helpMissing ? "সহায়তা আসেনি" : r.candidateAt ? "পৌঁছেছেন" : "অপেক্ষায়"}</Badge></div>
      <ul className="grid gap-3">{rows.map((p) => {
        const a = r.arrivals.find((x) => (x.bookingId ?? "") === p.bookingId);
        return (
          <li key={p.key} className="border-t border-line pt-3"><p className="mb-2 flex flex-wrap items-center justify-between gap-2"><strong>{p.who}</strong>{p.at ? <Badge tone="good">{showTime(p.at)}-এ পৌঁছেছেন</Badge> : <span className="text-soft">আসেননি</span>}</p>
            {a ? <ActionForm action={undoCheckIn} small tone="line" submit={<>ভুল হয়েছে, কেটে দিন<span className="sr-only">: {p.who}, {r.reference}</span></>} hidden={{ id: a.id }} />
              : <ActionForm action={checkIn} small className="flex flex-wrap items-start gap-3" submit={<>হাজিরা নিন<span className="sr-only">: {p.who}, {r.reference}</span></>} hidden={{ paperId: r.key, bookingId: p.bookingId }} confirm="কাগজের সঙ্গে মানুষ মিলিয়েছি" />}</li>);
      })}</ul>
      <OfficeNote r={r} />
      {r.reported ? <Notice tone="warn"><p>অফিস জেনেছে। কারণ জানতে চাইবেন না।</p></Notice> : r.helpMissing && <ActionForm action={centreReport} small tone="risk" submit={<>অফিসকে জানান, সহায়তা আসেনি<span className="sr-only">: {r.reference}</span></>} hidden={{ paperId: r.key }} />}
    </article>
  );
}
