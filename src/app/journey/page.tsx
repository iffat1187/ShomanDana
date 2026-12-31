import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/form";
import { JourneyForm } from "@/components/journey-form";
import { Beside, Badge, Facts, Notice, PageHead } from "@/components/ui";
import { budget, finishOf, slack, type Slot } from "@/domain/exam";
import { addDays, dhakaDay, showDay, showDayTime, taka, toBangla, toDhakaInput } from "@/domain/format";
import { dropJourney, pickJourney } from "@/server/actions/exams";
import { currentActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { listJourneys, timetable, travelOptions } from "@/server/exams";

export const metadata: Metadata = { title: "যাতায়াতের হিসাব" };
export const dynamic = "force-dynamic";

export default async function JourneyPage({ searchParams }: { searchParams: Promise<{ pair?: string }> }) {
  const { pair } = await searchParams;
  const db = await getDb();
  const now = new Date();
  const actor = await currentActor();
  const me = actor?.role === "candidate" ? actor : null;
  const [options, mine, routes] = await Promise.all([travelOptions(db, now), me ? timetable(db, me) : [], me ? listJourneys(db, me) : []]);
  const slots: Slot[] = mine.filter((p) => p.endAt > now);
  const pairs = slots.slice(1).map((to, i) => { const from = slots[i]!; return { key: `${from.key}|${to.key}`, label: `${from.title} থেকে ${to.title}, ${showDay(to.reportAt)}`, from, to, finish: toDhakaInput(finishOf(from)), report: toDhakaInput(to.reportAt) }; });
  const tomorrow = addDays(dhakaDay(now), 1);
  return (
    <div className="wrap py-9">
      <PageHead who="therapy" title="যাতায়াতের হিসাব">এক কেন্দ্র থেকে আরেক কেন্দ্রে যেতে সময় ও টাকা কুলোবে তো? {me ? "পথ রেখে দিলে সময়সূচিতেও দেখা যাবে।" : "অ্যাকাউন্ট ছাড়াই হিসাব করা যায়, কিছু জমা হয় না।"}</PageHead>
      <Beside who="school">
      {pairs.map((p) => {
        const mineHere = routes.filter((r) => `${r.fromKey}|${r.toKey}` === p.key);
        return mineHere.length > 0 && (
          <section key={p.key} className="mb-8" aria-labelledby={`h${p.key}`}><h2 id={`h${p.key}`} className="mb-3">{p.label}</h2>
            <ul className="grid gap-4 md:grid-cols-2">{mineHere.map((r) => {
              const left = slack(finishOf(p.from), p.to.reportAt, r), cost = budget(r.costs, r.funds);
              return (
                <li key={r.id} className={`card grid content-start gap-3 ${r.chosen ? "!border-2 !border-teal" : ""}`}><div className="flex flex-wrap items-center justify-between gap-2"><h3>{r.label}</h3>{r.chosen && <Badge tone="good">এটি নিয়েছি</Badge>}</div>
                  <Facts rows={[["সময়", <span key="t" className={left < 0 ? "font-bold text-rust" : ""}>{left < 0 ? `${toBangla(-left)} মিনিট কম` : `${toBangla(left)} মিনিট থাকে`}</span>], ["খরচ", `${taka(cost.total)}${cost.unknown.length ? " + অজানা" : ""}`], ["টাকা", cost.short === null ? "হাতের টাকা লেখা নেই" : cost.short ? `${cost.unknown.length ? "অন্তত " : ""}${taka(cost.short)} কম` : cost.left === null ? "পুরো খরচ জানা নেই" : `${taka(cost.left)} থাকবে`]]} />
                  <div className="flex flex-wrap gap-3">{!r.chosen && <ActionForm action={pickJourney} small className="" submit={<>এটি নেব<span className="sr-only">: {r.label}</span></>} hidden={{ id: r.id }} />}<ActionForm action={dropJourney} small tone="line" className="" submit={<>মুছুন<span className="sr-only">: {r.label}</span></>} hidden={{ id: r.id }} /></div></li>
              );
            })}</ul></section>
        );
      })}
      <section id="save" className="card grid scroll-mt-4 gap-5"><h2>{pairs.length ? "নতুন পথ হিসাব করুন" : "হিসাব করুন"}</h2>
        <JourneyForm key={pair ?? "none"} chosen={pair} pairs={pairs.map(({ key, label, finish, report }) => ({ key, label, finish, report }))} finish={`${tomorrow}T12:00`} report={`${tomorrow}T13:30`} />
        {actor?.role !== "candidate" && !actor && <p className="text-soft">নিজের পরীক্ষার সঙ্গে জুড়তে <Link className="link" href="/login?next=/journey">পরীক্ষার্থী হিসেবে প্রবেশ করুন</Link>।</p>}
      </section>
      <section className="mt-10 grid gap-4" aria-labelledby="vetted"><h2 id="vetted">যাচাই করা যাতায়াত ও থাকার জায়গা</h2>
        <ul className="grid gap-4 md:grid-cols-3">{options.map((o) => <li key={o.id} className="border-t-4 border-amber pt-3"><p className="text-soft">{o.kind === "lodging" ? "থাকা" : "যাতায়াত"} · {o.centre}</p><h3>{o.name}</h3><p>{o.detail}</p><p className="font-semibold">{o.cost === null ? "খরচ জানা নেই" : taka(o.cost)}</p><p className="text-[.93rem] text-soft">দেখা হয়েছে {showDay(o.reviewedOn)}</p></li>)}</ul>
        <Notice><p>পর্যালোচনা ছাড়া কোনো থাকার জায়গা দেখানো হয় না। আপনার রাখা পথ শুধু আপনি দেখেন। হিসাবের সময়: {showDayTime(now)}।</p></Notice>
      </section>
      </Beside>
    </div>
  );
}
