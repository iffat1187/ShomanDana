import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CompareTable } from "@/components/agreement";
import { AgreementForm } from "@/components/agreement-form";
import { ActionForm } from "@/components/form";
import { Facts, Notice, PageHead } from "@/components/ui";
import { END_REASONS, FIELDS, FIELD_KEYS, showValue } from "@/domain/agreement";
import { finishOf } from "@/domain/exam";
import { showDayTime, showTime, toBangla } from "@/domain/format";
import { LANGUAGES } from "@/domain/options";
import { confirm, leave } from "@/server/actions/agreements";
import { getAgreement } from "@/server/agreements";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { isId, orMissing } from "@/server/form";

export const metadata: Metadata = { title: "নির্ভুল: তথ্য মিলিয়ে নেওয়া" };

export default async function Agreement({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await pageActor(`/agreements/${id}`, "candidate", "scribe");
  if (!isId(id)) notFound();
  const a = await orMissing(getAgreement(await getDb(), actor, id, new Date()));
  const other = a.me === "candidate" ? "শ্রুতিলেখক" : "পরীক্ষার্থী";
  const names = a.me === "candidate" ? { one: "আপনি", two: "শ্রুতিলেখক" } : { one: "পরীক্ষার্থী", two: "আপনি" };
  const wrong = a.closed?.filter((r) => r.state === "mismatch") ?? [];
  const back = a.me === "candidate" ? `/entries/${a.entryId}/support` : "/scribe/invites";
  return (
    <div className="wrap grid gap-6 py-9">
      <div><PageHead who="scribe" title={`নির্ভুল: ${a.title}`}>{a.exam}। দুজন আলাদা করে লিখবেন, পরে অফিসের বিজ্ঞপ্তির সঙ্গে মেলানো হবে।</PageHead><Link href={back} className="link">ফিরে যান</Link></div>
      {!a.live ? <Notice tone="bad" title="এই যাচাই আর চলে না"><p>{a.endReason ? END_REASONS[a.endReason] : a.expiresAt <= new Date() ? END_REASONS.expired : END_REASONS.changed}। আগের উত্তর ও নিশ্চিত করা আর গোনা হবে না। অফিস নতুন করে খুলবে।</p></Notice> : <>
        <ul className="grid gap-3 sm:grid-cols-2">{[["আপনি", a.sent || a.state !== "answering", a.confirmed], [other, a.otherSent || a.state !== "answering", a.otherConfirmed]].map(([who, sent, ok]) => (
          <li key={String(who)} className="card !py-4"><strong>{who}</strong><p className="text-soft">{sent ? "উত্তর দেওয়া হয়েছে" : "উত্তর বাকি"}{(a.state === "confirming" || a.state === "done") && (ok ? ", নিশ্চিত করেছেন" : ", নিশ্চিত করা বাকি")}</p></li>))}</ul>
        {a.state === "answering" && wrong.length > 0 && <Notice tone="bad" title={`মেলেনি: ${wrong.map((r) => FIELDS[r.field].label).join(", ")}`}>
          <ul>{wrong.map((r) => <li key={r.field}>{FIELDS[r.field].label}: {names.one} {showValue(r.field, r.one)}, {names.two} {showValue(r.field, r.two)}। অফিসের বিজ্ঞপ্তিতে <strong>{showValue(r.field, r.office)}</strong>।</li>)}</ul></Notice>}
        {a.state === "answering" && !a.sent && <>{a.round > 1 && <p>শুধু যা মেলেনি তা আবার লিখুন। বাকিগুলো ঠিক আছে।</p>}
          <AgreementForm key={a.round} id={a.id} round={a.round} fields={FIELD_KEYS.filter((f) => a.openFields.includes(f))} centres={a.centres} meetings={a.meetings} /></>}
        {a.state === "answering" && a.sent && <div className="card grid gap-3"><h2>আপনার উত্তর রাখা হয়েছে</h2><Facts rows={FIELD_KEYS.map((f) => [FIELDS[f].label, showValue(f, a.mine![f])])} /><p className="text-soft">{other} উত্তর দিলে দুজনেই ফল দেখবেন। তার আগে কেউ অন্যজনের উত্তর দেখেন না।</p></div>}
        {a.state === "review" && <Notice tone="warn" title="পর্যালোচনা দরকার"><p>অফিসের বিজ্ঞপ্তিতে সব তথ্য নেই, তাই মিলেছে বলা যাচ্ছে না। কর্মকর্তা জেনেছেন। বিজ্ঞপ্তি ঠিক হলে নতুন যাচাই খুলবে।</p></Notice>}
        {a.state === "confirming" && <div className="card grid gap-3 !border-teal"><h2>সব মিলেছে</h2><p>দুজনকেই আলাদা করে নিশ্চিত করতে হবে।</p>{a.confirmed ? <p className="font-bold">আপনি নিশ্চিত করেছেন। {other}ের নিশ্চিত করা বাকি।</p> : <ActionForm action={confirm} submit="তথ্যগুলো ঠিক, আমি নিশ্চিত" hidden={{ id: a.id }} />}</div>}
        {a.state === "done" && <Notice tone="good" title="দুজনেই নিশ্চিত করেছেন"><p><Link className="link" href={`/agreements/${a.id}/receipt`}>ছাপার কাগজ খুলুন</Link></p></Notice>}
      </>}
      {a.closed && <section aria-labelledby="r"><h2 id="r" className="mb-3">পাশাপাশি</h2><CompareTable rows={a.closed} {...names} /></section>}
      {a.closed && <section aria-labelledby="s"><h2 id="s" className="mb-3">সঙ্গে জেনে রাখুন</h2><Facts rows={[["পৌঁছানো", showDayTime(a.reportAt)], ["শেষ", `${showTime(finishOf(a))}${a.extra ? `, বাড়তি ${toBangla(a.extra)} মিনিটসহ` : ""}`], ["লেখার ভাষা", LANGUAGES[a.language]], ["বিজ্ঞপ্তির সংস্করণ", toBangla(a.revision)]]} /></section>}
      {a.live && <div className="grid gap-3 border-t border-line pt-5">{a.state !== "done" && <p className="text-soft">উত্তর দেওয়ার শেষ সময়: {showDayTime(a.expiresAt)}</p>}
        <details><summary className="link w-fit">এই যাচাই থেকে বেরিয়ে যান</summary><ActionForm className="mt-3 grid gap-3" action={leave} small tone="risk" submit="বেরিয়ে যান" hidden={{ id: a.id }} confirm="যাচাই বন্ধ হবে। শ্রুতিলেখকের অনুমোদন থাকবে" /></details></div>}
    </div>
  );
}
