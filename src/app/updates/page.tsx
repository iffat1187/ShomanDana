import type { Metadata } from "next";
import Link from "next/link";
import { Choices } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Beside, Badge, Empty, PageHead } from "@/components/ui";
import { ARRIVAL_TEXT, RECIPIENTS } from "@/domain/day";
import { showDayTime, toBangla } from "@/domain/format";
import { arrival, read } from "@/server/actions/day";
import { pageActor } from "@/server/auth";
import { arrivalConsent } from "@/server/day";
import { getDb } from "@/server/db";
import { listUpdates } from "@/server/updates";

export const metadata: Metadata = { title: "আপডেট" };

export default async function Updates() {
  const actor = await pageActor("/updates", "candidate", "scribe", "officer", "centre");
  const db = await getDb();
  const [all, consent] = await Promise.all([listUpdates(db, actor), actor.role === "candidate" ? arrivalConsent(db, actor) : null]);
  const unread = all.filter((u) => !u.readAt), old = all.filter((u) => u.readAt);
  return (
    <div className="wrap py-9">
      <PageHead who="reentry" title="আপডেট" aside={unread.length > 1 && <ActionForm action={read} small tone="line" submit="সব দেখা হয়েছে" hidden={{ all: "yes" }} />}>খবর শুধু এই অ্যাপেই আসে। কোনো এসএমএস বা ইমেইল যায় না।</PageHead>
      <Beside who="family"><div className="grid gap-9">
      <section><h2 className="mb-3">নতুন, {toBangla(unread.length)}টি</h2>
        {!unread.length && <Empty title="নতুন কোনো খবর নেই" />}
        <ul className="grid gap-3">{unread.map((u) => <li key={u.id} className="card flex flex-wrap items-center justify-between gap-3 !border-teal"><div className="min-w-0 max-w-xl"><p className="font-bold">{u.body}</p><p className="text-[.93rem] text-soft">{showDayTime(u.at)}</p></div>
          <div className="flex flex-wrap items-start gap-2">{u.href !== "/updates" && <Link href={u.href} className="btn btn-line btn-small">খুলুন<span className="sr-only">: {u.body}</span></Link>}<ActionForm action={read} small tone="line" submit={<>দেখেছি<span className="sr-only">: {u.body}</span></>} hidden={{ id: u.id }} /></div></li>)}</ul></section>
      {actor.role === "candidate" && <section aria-labelledby="arrive" className="card grid gap-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 id="arrive">পৌঁছানোর খবর কাউকে দেবেন?</h2><Badge tone="warn">অনুকরণ, বাস্তবে কিছু পাঠায় না</Badge></div>
        <p>কেন্দ্রের কর্মী হাজিরা নিলে শুধু এই কথাটি যেত: <strong>“{ARRIVAL_TEXT}”</strong> কোন কেন্দ্র, কী সহায়তা বা অন্য কোনো তথ্য থাকবে না।</p>
        <ActionForm action={arrival} small submit="পছন্দ রাখুন"><Choices legend="কাকে জানানো যাবে" name="recipient" type="radio" options={{ no: "কাউকে নয়", ...RECIPIENTS }} chosen={[consent ?? "no"]} /></ActionForm></section>}
      {old.length > 0 && <section aria-labelledby="old"><h2 id="old" className="mb-3">আগে দেখা</h2><ul className="grid gap-2">{old.map((u) => <li key={u.id} className="flex flex-wrap justify-between gap-x-4 border-b border-line pb-2"><Link className="link" href={u.href}>{u.body}</Link><span className="text-[.93rem] text-soft">{showDayTime(u.at)}</span></li>)}</ul></section>}
      </div></Beside>
    </div>
  );
}
