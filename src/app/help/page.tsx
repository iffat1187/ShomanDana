import type { Metadata } from "next";
import Link from "next/link";
import { Choices, SelectField, TextArea } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Empty, Notice, PageHead } from "@/components/ui";
import { HELP, type HelpKind } from "@/domain/day";
import { showDayTime, toBangla } from "@/domain/format";
import { help, helpDone } from "@/server/actions/day";
import { pageActor } from "@/server/auth";
import { myHelp } from "@/server/day";
import { getDb } from "@/server/db";
import { listEntries } from "@/server/exams";

export const metadata: Metadata = { title: "সাহায্য চাই" };

export default async function Help({ searchParams }: { searchParams: Promise<{ kind?: string; entry?: string }> }) {
  const actor = await pageActor("/help", "candidate");
  const ask = await searchParams;
  const db = await getDb();
  const [cases, entries] = await Promise.all([myHelp(db, actor), listEntries(db, actor)]);
  const now = new Date();
  const labels = Object.fromEntries(Object.entries(HELP).map(([k, v]) => [k, v.label]));
  const kind = Object.hasOwn(HELP, ask.kind ?? "") ? (ask.kind as HelpKind) : undefined;
  return (
    <div className="wrap py-9">
      <PageHead who="therapy" title="সাহায্য চাই">অপরিচিত কারও সঙ্গে সরাসরি কথা বলতে হবে না। প্রতিটি অনুরোধ একজন নির্দিষ্ট কর্মকর্তা দেখেন।</PageHead>
      <div className="grid items-start gap-7 lg:grid-cols-2">
        {entries.length ? <ActionForm className="card grid gap-5" action={help} submit="সাহায্য চাই">
          <SelectField label="কোন পরীক্ষা" name="entryId" options={Object.fromEntries(entries.map((e) => [e.id, e.exam]))} defaultValue={entries.some((e) => e.id === ask.entry) ? ask.entry : entries[0]!.id} />
          <Choices legend="কী নিয়ে" name="kind" type="radio" options={labels} chosen={kind ? [kind] : []} />
          <TextArea label="আর কিছু বলতে চাইলে" name="note" rows={2} hint="শুধু ওই কর্মকর্তা দেখবেন। নাম বা ফোন লিখবেন না" />
        </ActionForm> : <Empty title="আগে একটি পরীক্ষার আবেদন শুরু করুন"><Link className="link" href="/exams">পরীক্ষা খুঁজুন</Link></Empty>}
        <section aria-labelledby="mine" className="grid gap-4"><h2 id="mine">আমার অনুরোধ</h2>
          {!cases.length && <p className="text-soft">এখনো কোনো অনুরোধ নেই।</p>}
          {cases.map((c) => (
            <article key={c.id} className="card grid gap-3"><div className="flex flex-wrap items-start justify-between gap-2"><h3>{HELP[c.kind].label}</h3><Badge tone={c.closedAt ? "plain" : c.answeredAt ? "good" : "warn"}>{c.closedAt ? "শেষ" : c.answeredAt ? "উত্তর এসেছে" : "উত্তর বাকি"}</Badge></div>
              <p className="text-soft">{c.exam}{c.times > 1 && ` · ${toBangla(c.times)} বার জানিয়েছেন, একটিই অনুরোধ`}</p>
              {c.note && <p className="whitespace-pre-line">আপনি: {c.note}</p>}{c.answer && <p><strong>{c.owner}:</strong> {c.answer}</p>}
              {!c.closedAt && <><p>দায়িত্বে <strong>{c.owner}</strong>। পরের খবর <strong>{showDayTime(c.nextAt)}</strong>-এর মধ্যে{c.nextAt < now && ", সময় পেরিয়েছে, সহায়তা ডেস্কে যান"}।</p><ActionForm action={helpDone} small tone="line" submit="আর দরকার নেই" hidden={{ id: c.id }} /></>}</article>
          ))}
          <Notice title="পরীক্ষার দিন কেন্দ্রে থাকলে"><p>অভ্যর্থনা ডেস্কে গিয়ে বলুন, “আমার সহায়তা দরকার”। প্রবেশপত্র দেখালেই হবে। কারণ বলতে হবে না।</p></Notice>
          <p className="text-soft">নিয়ম জানতে <Link className="link" href="/guide">প্রশ্ন করুন</Link>, অনুশীলনের জন্য <Link className="link" href="/resources">উপকরণ দেখুন</Link>।</p>
        </section>
      </div>
    </div>
  );
}
