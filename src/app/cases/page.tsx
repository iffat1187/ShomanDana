import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bell, Clock } from "lucide-react";
import { Badge, Empty, PageHead, type Tone } from "@/components/ui";
import { ActionForm } from "@/components/form";
import { PrefsCard } from "@/components/prefs";
import { Reasons, fee } from "@/components/result-card";
import { addDays, dhakaDay, showDay, showDayTime, toBangla } from "@/domain/format";
import { currentCapacity, openNow, standingBlocks } from "@/domain/match";
import { suggest } from "@/domain/suggest";
import { CAPACITIES, CASE_STATES, KINDS, type CaseState } from "@/domain/options";
import { read } from "@/server/actions/day";
import { alertMe, save } from "@/server/actions/saved";
import { pageActor } from "@/server/auth";
import { listServices } from "@/server/catalogue";
import { getDb } from "@/server/db";
import { getPrefs, listSaved } from "@/server/family";
import { listCases, type CaseView } from "@/server/requests";
import { listGoals } from "@/server/support";
import { listUpdates } from "@/server/updates";

export const metadata: Metadata = { title: "আমার সহায়তা" };

export const STATE_TONE: Record<CaseState, Tone> = { waiting: "plain", visit: "warn", needs_option: "bad", started: "good" };

/** Who acts next, and by when. */
function next(c: CaseView, now: Date): string {
  const last = c.attempts.at(-1);
  if (c.state === "waiting" && last) {
    return last.dueAt < now ? `${last.orgName} এখনো উত্তর দেয়নি। সময় ছিল ${showDayTime(last.dueAt)} পর্যন্ত।` : `${last.orgName} উত্তর দেবে ${showDayTime(last.dueAt)}-এর মধ্যে।`;
  }
  if (c.state === "visit" && last?.visitAt && last.visitAt < now) return `আপনার পালা। সাক্ষাতের সময় ছিল ${showDayTime(last.visitAt)}। সেবা শুরু হয়েছে কি না জানান।`;
  if (c.state === "visit" && last?.visitAt) return `আপনার পালা। সাক্ষাৎ ${showDayTime(last.visitAt)}। এরপর জানাবেন সেবা শুরু হয়েছে কি না।`;
  if (c.state === "needs_option") return "আপনার পালা। অন্য একটি প্রতিষ্ঠান বেছে নিন।";
  return `সেবা শুরু হয়েছে ${c.startedAt ? showDay(c.startedAt) : ""}।`;
}

/** Overdue first, then a refusal, then a visit that has passed, then one still to come. */
const rank = (c: CaseView, now: Date) => c.state === "waiting" ? 0 : c.state === "needs_option" ? 1 : c.attempts.at(-1)!.visitAt! < now ? 2 : 3;

function CaseCard({ c, now, main }: { c: CaseView; now: Date; main: boolean }) {
  return (
    <li className="card grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5"><h3>{KINDS[c.kind].label}</h3><Badge tone={STATE_TONE[c.state]}>{CASE_STATES[c.state]}</Badge></div>
        <p className="flex gap-2 text-soft"><Clock aria-hidden className="mt-1.5 size-4 shrink-0" />{next(c, now)}</p>
      </div>
      <Link href={`/cases/${c.id}`} className={`btn ${main ? "btn-main" : "btn-line"}`}>খুলুন<span className="sr-only">: {KINDS[c.kind].label}</span><ArrowRight aria-hidden className="size-4" /></Link>
    </li>
  );
}

export default async function Cases() {
  const actor = await pageActor("/cases", "family");
  const now = new Date(), db = await getDb();
  const all = await listCases(db, actor, now);
  const [goals, news, saved, prefs, services] = await Promise.all([listGoals(db, actor, now), listUpdates(db, actor), listSaved(db, actor), getPrefs(db, actor), listServices(db)]);
  const needsYou = (c: CaseView) => c.state === "needs_option" || c.state === "visit" || (c.state === "waiting" && c.attempts.at(-1)!.dueAt < now);
  const mine = all.filter(needsYou).sort((a, b) => rank(a, now) - rank(b, now));
  // Plan tasks the family owns that are due within three days, or late.
  const soon = goals.flatMap((g) => g.tasks).filter((t) => !t.done && t.owner === "family" && t.dueOn <= addDays(dhakaDay(now), 3)).slice(0, 3);
  const unread = news.filter((n) => !n.readAt);
  const groups: [string, CaseView[]][] = [
    ["উত্তরের অপেক্ষায়", all.filter((c) => c.state === "waiting" && !needsYou(c))],
    ["শেষ হয়েছে", all.filter((c) => c.state === "started")],
  ];
  const ideas = prefs ? suggest(services, prefs, now, saved.map((s) => s.id)) : [];
  return (
    <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-9 py-9">
      <section aria-labelledby="now">
        <PageHead who="family" title="আমার সহায়তা" aside={<Link href="/plan" className="link">পরিকল্পনা ও খরচ</Link>}>অনুরোধ, সংরক্ষিত সেবা আর আসনের খবর এক জায়গায়। শুধু আপনিই এটি দেখেন।</PageHead>
        <h2 id="now" className="mb-3">এখন কী করবেন?</h2>
        {!mine.length && !soon.length && (all.length
          ? <p className="card">এখন আপনার কিছু করার নেই।</p>
          : <Empty title="এখনো কোনো অনুরোধ নেই"><p className="mb-4">আগে একটি সেবা খুঁজে নিন। পাঠানোর আগে দেখবেন কোন তথ্য যাবে।</p><Link href="/#find" className="btn btn-main">সেবা খুঁজুন</Link></Empty>)}
        <ul className="grid gap-3">
          {mine.map((c) => <CaseCard key={c.id} c={c} now={now} main />)}
          {soon.map((t) => <li key={t.id} className="card flex flex-wrap items-center justify-between gap-3"><div><h3>{t.title}</h3><p className="text-soft">পরিকল্পনার কাজ, {t.dueOn < dhakaDay(now) ? "সময় ছিল" : "শেষ দিন"} {showDay(t.dueOn)}</p></div><Link href="/plan" className="btn btn-line">পরিকল্পনা খুলুন<span className="sr-only">: {t.title}</span></Link></li>)}
        </ul>
      </section>

      {unread.length > 0 && <section aria-labelledby="news"><h2 id="news" className="mb-3">আসনের নতুন খবর, {toBangla(unread.length)}টি</h2>
        <ul className="grid gap-3">{unread.map((u) => <li key={u.id} className="card flex flex-wrap items-center justify-between gap-3 !border-teal"><div className="min-w-0 max-w-xl"><p className="font-bold">{u.body}</p><p className="text-[.93rem] text-soft">{showDayTime(u.at)}</p></div>
          <div className="flex flex-wrap items-start gap-2"><Link href={u.href} className="btn btn-main btn-small">অবস্থা দেখুন<span className="sr-only">: {u.body}</span></Link><ActionForm action={read} small tone="line" submit={<>দেখেছি<span className="sr-only">: {u.body}</span></>} hidden={{ id: u.id }} /></div></li>)}</ul></section>}

      {groups.filter(([, list]) => list.length).map(([title, list]) => (
        <section key={title}><h2 className="mb-3">{title}</h2><ul className="grid gap-3">{list.map((c) => <CaseCard key={c.id} c={c} now={now} main={false} />)}</ul></section>
      ))}

      <section aria-labelledby="saved"><h2 id="saved">সংরক্ষিত সেবা</h2>
        <p className="mb-3 text-soft">সংরক্ষণ মানে আবেদন নয়, আসনও ধরে রাখা হয় না। আসনের খবর শুধু এই পেজে আসে, এসএমএস বা ইমেইল যায় না।</p>
        {!saved.length && <p className="card">এখনো কিছু সংরক্ষণ করেননি। খোঁজার ফল বা সেবার পেজে “সেবা সংরক্ষণ করুন” পাবেন।</p>}
        <ul className="grid gap-3">{saved.map(({ id, title, alert, service: s }) => {
          const seat = s && currentCapacity(s, now), blocked = s ? standingBlocks(s, now) : [];
          return (
            <li key={id} className="card grid gap-3 lg:grid-cols-[1fr_auto] lg:items-start">
              <div className="grid justify-items-start gap-1.5"><h3>{s ? <Link href={`/services/${id}`} className="link">{title}</Link> : title}</h3>
                {s ? <><Badge tone={blocked.length ? "bad" : seat === "open" ? "good" : "warn"}>{blocked[0] ?? (seat === "unknown" ? "আসনের তথ্য পুরোনো" : CAPACITIES[seat!])}</Badge>
                  <p className="text-soft">{s.orgName} · {fee(s)} · আসনের তথ্য {showDay(s.capacityAt)}{s.check && ` · যাচাই ${showDay(s.check.checkedAt)}`}</p></>
                  : <Badge tone="bad">এখন তালিকায় নেই</Badge>}
                {alert && <p className="flex items-center gap-1.5 font-semibold"><Bell aria-hidden className="size-4" />আসন খুললে জানানো হবে</p>}</div>
              <div className="flex flex-wrap items-start gap-2">
                {(alert || (s && !openNow(s, now))) && <ActionForm action={alertMe} small tone="line" submit={<>{alert ? "আসনের খবর বন্ধ করুন" : "আসন খালি হলে জানাবেন"}<span className="sr-only">: {title}</span></>} hidden={{ serviceId: id, on: alert ? "no" : "yes" }} />}
                <ActionForm action={save} small tone="line" submit={<>সরান<span className="sr-only">: {title}</span></>} hidden={{ serviceId: id, on: "no" }} /></div>
            </li>
          );
        })}</ul></section>

      {prefs && <section aria-labelledby="ideas"><h2 id="ideas">আপনার পছন্দের সঙ্গে মেলে</h2>
        <p className="mb-3 text-soft">বয়সের পরিসর থেকে মেলানো, তাই পাঠানোর আগে সঠিক বয়স দিয়ে দেখে নিন।</p>
        {!ideas.length && <p className="card">এখন নতুন কোনো মিল নেই। আসন বা যাচাই বদলালে এখানে দেখা যাবে।</p>}
        <ul className="grid gap-3 md:grid-cols-2">{ideas.map(({ service: s, result }) => <li key={s.id} className="card grid content-start gap-2"><h3><Link href={`/services/${s.id}`} className="link">{s.title}</Link></h3><p className="text-soft">{s.orgName} · {fee(s)}</p><Reasons result={result} /></li>)}</ul></section>}
      <PrefsCard prefs={prefs} />
    </div>
  );
}
