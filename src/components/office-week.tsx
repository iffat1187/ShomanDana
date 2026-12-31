import { SelectField, TextArea, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Empty, Notice } from "@/components/ui";
import { HELP, SMALL_GROUP, type ShiftCount } from "@/domain/day";
import { showDay, showDayTime, showTime, toBangla, toDhakaInput } from "@/domain/format";
import { helpAnswer, sendNote } from "@/server/actions/day";
import type { DayPaper, HelpCase } from "@/server/day";
import { ReadyBadge } from "@/components/ready";

export function OfficeWeek({ papers }: { papers: DayPaper[] }) {
  if (!papers.length) return <Empty title="সামনের সাত দিনে কোনো পরীক্ষা নেই" />;
  return (
    <section aria-labelledby="week"><h2 id="week" className="mb-1">সামনের সাত দিন</h2><p className="mb-4 text-soft">যেখানে অফিসের কাজ বাকি, সেগুলো আগে।</p>
      <div className="grid items-start gap-5 lg:grid-cols-2">{papers.map((p) => {
        const old = p.missing.some((m) => m.text.startsWith("কেন্দ্রের নোটিশ"));
        return (
          <article key={p.key} className="card grid gap-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3>আবেদন {p.reference}</h3><p className="text-soft">{p.title} · {showDay(p.reportAt)}, {showTime(p.reportAt)} · {p.centre}, {p.place}</p></div><ReadyBadge p={p} /></div>
            {p.missing.length > 0 && <ul className="grid gap-1">{p.missing.map((m) => <li key={m.text}><strong>{m.text}</strong> <span className="text-soft">({m.owner})</span></li>)}</ul>}
            {[...p.advice, ...(p.bookings.some((b) => b.role === "primary" && b.state === "approved") && !p.practice ? ["অনুশীলনের সাক্ষাৎ ঠিক হয়নি"] : [])].map((a) => <p key={a} className="text-ask">{a}</p>)}
            <div className="grid gap-2 border-t border-line pt-3"><p><strong>কেন্দ্রের নোটিশ:</strong> {!p.note ? "পাঠানো হয়নি" : old ? "পুরোনো, আবার পাঠান" : `${showDayTime(p.note.sentAt)} পাঠানো, ${p.note.seenAt ? "কেন্দ্র দেখেছে" : "কেন্দ্র দেখেনি"}`}</p>
              {(!p.note || old) && p.accepted && <><p className="text-[.95rem]">যাবে: {p.current.join(", ") || "আলাদা কিছু লাগবে না"}</p><ActionForm action={sendNote} small submit={<>কেন্দ্রকে নোটিশ দিন<span className="sr-only">: {p.reference}, {p.title}</span></>} hidden={{ id: p.key }} /></>}</div></article>);
      })}</div></section>
  );
}

export function OfficeHelp({ cases, now }: { cases: HelpCase[]; now: Date }) {
  if (!cases.length) return <Empty title="কেউ সাহায্যের অপেক্ষায় নেই" />;
  return (
    <section aria-labelledby="help"><h2 id="help" className="mb-4">সাহায্যের অনুরোধ</h2><div className="grid items-start gap-5 lg:grid-cols-2">{cases.map((c) => (
      <article key={c.id} className="card grid gap-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3>{HELP[c.kind].label}</h3><p className="text-soft">আবেদন {c.reference} · {c.exam}</p></div><Badge tone={c.nextAt < now ? "bad" : c.answeredAt ? "good" : "warn"}>{c.nextAt < now ? "কথা দেওয়া সময় পেরিয়েছে" : c.answeredAt ? "উত্তর গেছে" : "নতুন"}</Badge></div>
        <p>পরের খবর দেওয়ার কথা <strong>{showDayTime(c.nextAt)}</strong>{c.times > 1 && ` · ${toBangla(c.times)} বার জানিয়েছেন`}</p>{c.note && <blockquote className="whitespace-pre-line border-s-4 border-amber ps-4">{c.note}</blockquote>}{c.answer && <p>আপনার উত্তর: {c.answer}</p>}
        <ActionForm key={c.answeredAt?.getTime() ?? 0} action={helpAnswer} small submit="উত্তর পাঠান" hidden={{ id: c.id }}><TextArea id={`a${c.id}`} label="উত্তর ও কী করা হচ্ছে" name="answer" rows={2} /><TextField id={`n${c.id}`} label="পরের খবর কখন" name="nextAt" type="datetime-local" defaultValue={toDhakaInput(new Date(Math.max(c.nextAt.getTime(), now.getTime() + 3_600_000)))} /><SelectField id={`c${c.id}`} label="অনুরোধটি" name="close" options={{ no: "খোলা থাকবে", yes: "মিটে গেছে, বন্ধ করুন" }} /></ActionForm></article>
    ))}</div></section>
  );
}

export function Shortage({ shown, hidden }: { shown: ShiftCount[]; hidden: boolean }) {
  return (
    <section aria-labelledby="gap"><h2 id="gap" className="mb-1">শ্রুতিলেখকের ঘাটতি</h2><p className="mb-4 text-soft">শিফট ও ভাষা ধরে। চাওয়া, অনুমোদিত আর কেন্দ্রে উপস্থিত আলাদা গোনা।</p>
      {shown.length > 0 && <div className="relative overflow-x-auto" role="region" aria-label="ঘাটতির টেবিল" tabIndex={0}><table className="table min-w-[34rem]"><thead><tr><th scope="col">শিফট</th><th scope="col">ভাষা</th><th scope="col">চেয়েছেন</th><th scope="col">অনুমোদিত</th><th scope="col">উপস্থিত</th><th scope="col">ঘাটতি</th></tr></thead><tbody>{shown.map((r) => <tr key={r.shift + r.language}><th scope="row">{r.shift}</th><td>{r.language}</td><td>{toBangla(r.asked)}</td><td>{toBangla(r.covered)}</td><td>{toBangla(r.attended)}</td><td><strong>{toBangla(r.asked - r.covered)}</strong></td></tr>)}</tbody></table></div>}
      {hidden && <div className="mt-4"><Notice><p>{toBangla(SMALL_GROUP)} জনের কম পরীক্ষার্থীর শিফট দেখানো হয়নি, যাতে কাউকে চেনা না যায়।</p></Notice></div>}
      <p className="mt-3 text-[.93rem] text-soft">আগের টার্মের সংখ্যাগুলো কাল্পনিক নমুনা।</p></section>
  );
}
