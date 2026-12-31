import type { Metadata } from "next";
import Link from "next/link";
import { SelectField, TextArea, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Empty, Notice, PageHead } from "@/components/ui";
import { addDays, dhakaDay, showDay, showDayTime, toBangla } from "@/domain/format";
import { standingBlocks } from "@/domain/match";
import { CORRECTION_FIELDS, SCRIBE_LEVELS } from "@/domain/options";
import { evidence as scribeEvidence } from "@/server/actions/scribes";
import { decide, evidence } from "@/server/actions/support";
import { pageActor } from "@/server/auth";
import { listServices } from "@/server/catalogue";
import { getDb } from "@/server/db";
import { evidenceQueue } from "@/server/scribes";
import { affiliation, openCorrections } from "@/server/support";

export const metadata: Metadata = { title: "যাচাই" };

export default async function Review() {
  const actor = await pageActor("/review", "verifier");
  const db = await getDb();
  const now = new Date();
  const [reports, services, own, scribes] = await Promise.all([openCorrections(db, actor), listServices(db), affiliation(db, actor), evidenceQueue(db, actor)]);
  const soon = addDays(dhakaDay(now), 14);
  const sorted = [...services].sort((a, b) => standingBlocks(b, now).length - standingBlocks(a, now).length);
  return (
    <div className="wrap grid gap-12 py-9">
      <section>
        <PageHead who="teacher" title="যাচাই">পরিবারের পাঠানো সংশোধন আর প্রতিটি সেবার প্রমাণের মেয়াদ। যে প্রতিষ্ঠানের সঙ্গে আপনার সম্পর্ক আছে, সেটির সিদ্ধান্ত আপনি নিতে পারবেন না।</PageHead>
        <h2 className="mb-4">সংশোধনের অনুরোধ, {toBangla(reports.length)}টি বাকি</h2>
        {!reports.length && <Empty title="কোনো সংশোধন বাকি নেই" />}
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {reports.map((k) => (
            <article key={k.id} className="card grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3><Link href={`/services/${k.serviceId}`} className="link">{k.title}</Link></h3><Badge tone="warn">{CORRECTION_FIELDS[k.field]}</Badge></div>
              <p className="text-soft">{k.org} · {showDayTime(k.at)}</p>
              <blockquote className="border-s-4 border-amber ps-4">{k.detail}</blockquote>
              {k.branchId === own ? <Notice tone="warn" title="আপনি সরে দাঁড়িয়েছেন"><p>এই প্রতিষ্ঠানের সঙ্গে আপনার সম্পর্ক আছে, তাই অন্য যাচাইকারী দেখবেন।</p></Notice> : (
                <ActionForm action={decide} submit="সিদ্ধান্ত রাখুন" hidden={{ id: k.id }}>
                  <SelectField id={`s-${k.id}`} label="সিদ্ধান্ত" name="state" empty="বেছে নিন" options={{ confirmed: "পরিবার ঠিক বলেছে", rejected: "আগের তথ্যই ঠিক" }} />
                  <TextArea id={`a-${k.id}`} label="কী দেখে বুঝলেন" name="answer" rows={2} />
                </ActionForm>
              )}
            </article>
          ))}
        </div>
      </section>
      {scribes.length > 0 && <section aria-labelledby="scribes"><h2 id="scribes" className="mb-1">শ্রুতিলেখকের শ্রেণির প্রমাণ</h2><p className="mb-4 text-soft">এই লেখা শুধু আপনি দেখেন। পরীক্ষা অফিস শুধু ফল জানে।</p>
        <ul className="grid gap-4 md:grid-cols-2">{scribes.map((s) => <li key={s.id} className="card grid gap-3"><h3>{s.code}</h3><p>নিজের দেওয়া শ্রেণি: <strong>{SCRIBE_LEVELS[s.level]}</strong></p><p>প্রমাণ: {s.note}</p>
          <ActionForm action={scribeEvidence} small submit="ফল রাখুন" hidden={{ id: s.id }}><SelectField id={`e-${s.id}`} label="ফল" name="result" empty="বেছে নিন" options={{ ok: "কাগজের সঙ্গে শ্রেণি মিলেছে", no: "মেলেনি" }} /></ActionForm></li>)}</ul></section>}
      <section aria-labelledby="proof"><h2 id="proof" className="mb-4">সেবার প্রমাণ</h2>
        <ul className="grid gap-3">
          {sorted.map((s) => {
            const blocks = standingBlocks(s, now);
            const ending = !blocks.length && s.check!.validUntil <= soon;
            return (
              <li key={s.id} className="card grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h3>{s.title}</h3><p className="text-soft">{s.orgName}{s.check && ` · মেয়াদ ${showDay(s.check.validUntil)}`}</p></div>
                  <Badge tone={blocks.length ? "bad" : ending ? "warn" : "good"}>{blocks[0] ?? (ending ? "মেয়াদ শেষের পথে" : "প্রমাণ ঠিক আছে")}</Badge>
                </div>
                {s.branchId === own ? <p className="text-soft">আপনার সম্পর্ক থাকায় এটি অন্য যাচাইকারী দেখবেন।</p> : (
                  <details><summary className="btn btn-line btn-small w-fit">প্রমাণ দেখে ফল লিখুন</summary>
                    <ActionForm className="mt-4 grid gap-4 md:grid-cols-3" action={evidence} submit="ফল রাখুন" hidden={{ serviceId: s.id }}>
                      <SelectField id={`st-${s.id}`} label="ফল" name="status" options={{ verified: "ঠিক আছে, নবায়ন", suspended: "স্থগিত, নতুন অনুরোধ বন্ধ" }} />
                      <TextField id={`d-${s.id}`} label="কত দিনের জন্য" name="days" inputMode="numeric" defaultValue="৯০" />
                      <TextField id={`nt-${s.id}`} label="কী দেখেছেন" name="note" />
                    </ActionForm>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
