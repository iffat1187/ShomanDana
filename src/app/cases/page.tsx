import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { Badge, Empty, PageHead, type Tone } from "@/components/ui";
import { showDay, showDayTime } from "@/domain/format";
import { CASE_STATES, KINDS, type CaseState } from "@/domain/options";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { listCases, type CaseView } from "@/server/requests";

export const metadata: Metadata = { title: "আমার অনুরোধ" };

export const STATE_TONE: Record<CaseState, Tone> = { waiting: "plain", visit: "warn", needs_option: "bad", started: "good" };

/** Who acts next, and by when. */
function next(c: CaseView, now: Date): string {
  const last = c.attempts.at(-1);
  if (c.state === "waiting" && last) {
    return last.dueAt < now ? `${last.orgName} এখনো উত্তর দেয়নি। সময় ছিল ${showDayTime(last.dueAt)} পর্যন্ত।` : `${last.orgName} উত্তর দেবে ${showDayTime(last.dueAt)}-এর মধ্যে।`;
  }
  if (c.state === "visit" && last?.visitAt) return `আপনার পালা। সাক্ষাৎ ${showDayTime(last.visitAt)}। এরপর জানাবেন সেবা শুরু হয়েছে কি না।`;
  if (c.state === "needs_option") return "আপনার পালা। অন্য একটি প্রতিষ্ঠান বেছে নিন।";
  return `সেবা শুরু হয়েছে ${c.startedAt ? showDay(c.startedAt) : ""}।`;
}

export default async function Cases() {
  const actor = await pageActor("/cases", "family");
  const now = new Date();
  const all = await listCases(await getDb(), actor, now);
  const mine = (c: CaseView) => c.state === "needs_option" || c.state === "visit" || (c.state === "waiting" && c.attempts.at(-1)!.dueAt < now);
  const groups: [string, CaseView[]][] = [
    ["এখন আপনার কিছু করার আছে", all.filter(mine)],
    ["উত্তরের অপেক্ষায়", all.filter((c) => c.state === "waiting" && !mine(c))],
    ["শেষ হয়েছে", all.filter((c) => c.state === "started")],
  ];
  return (
    <div className="wrap py-9">
      <PageHead title="আমার অনুরোধ" aside={<Link href="/#find" className="btn btn-line">নতুন সেবা খুঁজুন</Link>}>প্রতিটি প্রয়োজনের জন্য একটি অনুরোধ। প্রতিষ্ঠান বদলালেও ইতিহাস এক জায়গায় থাকে।</PageHead>
      {!all.length && <Empty title="এখনো কোনো অনুরোধ নেই"><p className="mb-4">আগে একটি সেবা খুঁজে নিন। পাঠানোর আগে দেখবেন কোন তথ্য যাবে।</p><Link href="/#find" className="btn btn-main">সেবা খুঁজুন</Link></Empty>}
      <div className="grid gap-8">
        {groups.filter(([, list]) => list.length).map(([title, list]) => (
          <section key={title}><h2 className="mb-3">{title}</h2>
            <ul className="grid gap-3">
              {list.map((c) => (
                <li key={c.id} className="card grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
                  <div className="grid gap-1.5">
                    <div className="flex flex-wrap items-center gap-2.5"><h3>{KINDS[c.kind].label}</h3><Badge tone={STATE_TONE[c.state]}>{CASE_STATES[c.state]}</Badge></div>
                    <p className="flex gap-2 text-soft"><Clock aria-hidden className="mt-1.5 size-4 shrink-0" />{next(c, now)}</p>
                  </div>
                  <Link href={`/cases/${c.id}`} className={`btn ${mine(c) ? "btn-main" : "btn-line"}`}>খুলুন<span className="sr-only">: {KINDS[c.kind].label}</span><ArrowRight aria-hidden className="size-4" /></Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
