import type { Metadata } from "next";
import { SelectField, TextArea } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Finder } from "@/components/finder";
import { Badge, Empty, Facts, Notice, PageHead } from "@/components/ui";
import { showDay, showDayTime, toBangla } from "@/domain/format";
import { CASE_STATES, FOLLOWUPS, KINDS, NEEDS } from "@/domain/options";
import { followUp } from "@/server/actions/support";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { listWork } from "@/server/support";
import { STATE_TONE } from "../cases/page";

export const metadata: Metadata = { title: "আমার কাজ" };

const NEXT = {
  waiting: "উত্তর আসা পর্যন্ত পরিবারকে জানিয়ে রাখুন।", visit: "সাক্ষাতের দিন যাওয়ার ব্যবস্থা আছে কি না জেনে নিন।",
  needs_option: "পরিবারের সঙ্গে বসে পরের প্রতিষ্ঠান দেখুন। বাছবেন ও সম্মতি দেবেন পরিবারই।", started: "সেবা চলছে কি না মাঝে মাঝে খোঁজ নিন।",
};

export default async function Work() {
  const actor = await pageActor("/work", "worker");
  const items = await listWork(await getDb(), actor, new Date());
  return (
    <div className="wrap grid gap-12 py-9">
      <section>
        <PageHead who="talk" title="আমার কাজ">{actor.alias} · {toBangla(items.length)}টি পরিবার এখন আপনাকে অনুমতি দিয়ে রেখেছে। মেয়াদ শেষ হলে বা অনুমতি তুলে নিলে অনুরোধটি এখান থেকে সরে যায়।</PageHead>
        {!items.length && <Empty title="এখন কোনো পরিবারের অনুমতি নেই"><p>পরিবার নিজের অনুরোধের পেজ থেকে অনুমতি দিলে এখানে আসবে।</p></Empty>}
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {items.map((w) => (
            <article key={w.caseId} className="card grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><h2>{KINDS[w.kind].label}</h2><Badge tone={STATE_TONE[w.state]}>{CASE_STATES[w.state]}</Badge></div>
              <Facts rows={[
                ["নম্বর", w.reference], ["বয়সের পরিসর", w.ageBand], ["দরকারি সুবিধা", w.needs.map((n) => NEEDS[n]).join(", ") || "বলা হয়নি"],
                ...(w.visitAt ? [["সাক্ষাৎ", showDayTime(w.visitAt)]] : w.dueAt ? [["উত্তরের সময়", showDayTime(w.dueAt)]] : []) as [string, string][],
                ["অনুমতির মেয়াদ", showDay(w.until)],
              ]} />
              <Notice><p>{NEXT[w.state]}</p></Notice>
              {w.notes.length > 0 && <ul className="grid gap-2 border-s-2 border-line ps-4">{w.notes.map((n) => <li key={n.id}><p>{FOLLOWUPS[n.kind]}{n.note && `: ${n.note}`}</p><p className="text-[.9rem] text-soft">{showDayTime(n.at)}</p></li>)}</ul>}
              <ActionForm action={followUp} submit="খোঁজ লিখে রাখুন" hidden={{ caseId: w.caseId }} resetOnOk>
                <SelectField id={`k-${w.caseId}`} label="কী করলেন" name="kind" empty="বেছে নিন" options={FOLLOWUPS} />
                <TextArea id={`n-${w.caseId}`} label="ছোট নোট" name="note" rows={2} hint="পরিবারও দেখবে। নাম, ফোন বা রোগের কথা লিখবেন না।" />
              </ActionForm>
            </article>
          ))}
        </div>
      </section>
      <section aria-labelledby="walkin" className="grid gap-5 border-t border-line pt-9">
        <div className="max-w-3xl"><h2 id="walkin">ফোন নেই এমন শিশুর হয়ে খুঁজুন</h2>
          <p className="mt-1.5">পাশে বসে প্রশ্নগুলো জিজ্ঞাসা করুন। নাম, ঠিকানা বা পরিচয় লাগে না, আর কিছু জমা হয় না। আপনি পরিবারের হয়ে অনুরোধ পাঠাতে পারবেন না। যেখানে সরাসরি যাওয়া যায়, সেবার পেজে সেই ডেস্কের কথা লেখা আছে।</p></div>
        <Finder />
      </section>
    </div>
  );
}
