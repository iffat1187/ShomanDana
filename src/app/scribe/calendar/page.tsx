import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { BookingBadge } from "@/components/duty";
import { TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Empty, Notice, PageHead } from "@/components/ui";
import { dhakaDay, showDay, showTime, toBangla } from "@/domain/format";
import { PAIR_ROLES, clash, dutyTime } from "@/domain/pairing";
import { addBlock, dropBlock } from "@/server/actions/scribes";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { scribeDay } from "@/server/scribes";

export const metadata: Metadata = { title: "আমার সময়" };

export default async function ScribeCalendar() {
  const actor = await pageActor("/scribe/calendar", "scribe");
  const { blocks, bookings, travel } = await scribeDay(await getDb(), actor, new Date());
  const now = new Date();
  const duties = bookings.filter((b) => ["invited", "accepted", "approved"].includes(b.state) && b.endAt > now);
  const fixed = [...blocks.map((b) => ({ id: b.id, name: "আপনার ব্যস্ত সময়", busy: { from: b.startAt, to: b.endAt } })), ...duties.filter((d) => d.state !== "invited").map((d) => ({ id: d.id, name: `${d.title}, ${PAIR_ROLES[d.role]}`, busy: dutyTime(d) }))];
  const rows = [
    ...blocks.map((b) => ({ id: b.id, from: b.startAt, to: b.endAt, block: b, duty: null })),
    ...duties.map((d) => ({ id: d.id, from: d.reportAt, to: dutyTime(d).to, block: null, duty: d })),
  ].sort((a, b) => a.from.getTime() - b.from.getTime());
  const days = [...new Set(rows.map((r) => dhakaDay(r.from)))];
  return (
    <div className="wrap py-9">
      <PageHead who="scribe" title="আমার সময়">যে সময় পারবেন না তা লিখে রাখুন। তখন আমন্ত্রণ আসবে না।</PageHead>
      <div className="grid items-start gap-7 lg:grid-cols-[1.35fr_1fr]">
        <div className="grid gap-7">{!rows.length && <Empty title="সামনে কিছু লেখা নেই" />}
          {days.map((day) => (
            <section key={day} aria-labelledby={`d${day}`}><h2 id={`d${day}`} className="mb-3 !text-[1.25rem]">{showDay(day)}</h2>
              <ol className="grid gap-3">{rows.filter((r) => dhakaDay(r.from) === day).map((r) => {
                const hits = r.duty ? fixed.filter((f) => f.id !== r.id).map((f) => ({ name: f.name, kind: clash(dutyTime(r.duty!), f.busy, travel) })).filter((h) => h.kind) : [];
                return (
                  <li key={r.id} className={`grid gap-2 border-s-4 ps-4 ${r.duty ? "border-teal" : "border-amber"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-bold">{showTime(r.from)} থেকে {dhakaDay(r.to) === day ? "" : `${showDay(r.to)}, `}{showTime(r.to)}</p>{r.duty ? <BookingBadge state={r.duty.state} /> : <Badge><Lock aria-hidden className="size-4" />ব্যস্ত</Badge>}</div>
                    {r.duty ? <p>{r.duty.title}, {PAIR_ROLES[r.duty.role]} · {r.duty.centre}</p> : <p>{r.block!.reason || "কারণ লেখা নেই"} <span className="text-soft">(শুধু আপনি দেখছেন)</span></p>}
                    {hits.map((h) => <Notice key={h.name} tone="bad" title={h.kind === "overlap" ? "একই সময়ে আরেকটি কাজ" : "যাওয়ার সময় নেই"}><p>{h.name}{h.kind === "travel" ? `। আরেক কেন্দ্রে যেতে আপনি ${toBangla(travel)} মিনিট ধরেছেন` : ""}।</p></Notice>)}
                    {r.block && <ActionForm action={dropBlock} small tone="line" submit={<>মুছুন<span className="sr-only">: {showTime(r.from)}</span></>} hidden={{ id: r.id }} />}
                  </li>
                );
              })}</ol></section>
          ))}
        </div>
        <section className="card grid gap-4"><h2>ব্যস্ত সময় যোগ করুন</h2>
          <ActionForm action={addBlock} submit="সময় আটকে রাখুন" resetOnOk><TextField label="শুরু" name="startAt" type="datetime-local" /><TextField label="শেষ" name="endAt" type="datetime-local" /><TextField label="কারণ, চাইলে" name="reason" hint="অফিস বা পরীক্ষার্থী কারণটি দেখবেন না, শুধু জানবেন সময়টি ফাঁকা নেই" /></ActionForm>
        </section>
      </div>
    </div>
  );
}
