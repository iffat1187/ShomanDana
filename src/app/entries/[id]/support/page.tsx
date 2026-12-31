import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScribePart } from "@/components/scribe-part";
import { EntryTabs } from "@/components/entry-tabs";
import { ActionForm } from "@/components/form";
import { Beside, Badge, Notice, PageHead } from "@/components/ui";
import { ADJUSTMENTS, DECISIONS } from "@/domain/exam";
import { toBangla } from "@/domain/format";
import { keysOf } from "@/domain/options";
import { ask } from "@/server/actions/exams";
import { myAgreements } from "@/server/agreements";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { getEntry, listAdjustments } from "@/server/exams";
import { isId, orMissing } from "@/server/form";
import { pairing } from "@/server/scribes";

export const metadata: Metadata = { title: "সুবিধা ও অনুমোদন" };

export default async function Support({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await pageActor(`/entries/${id}/support`, "candidate");
  if (!isId(id)) notFound();
  const db = await getDb();
  const e = await orMissing(getEntry(db, actor, id));
  const now = new Date();
  const [rows, pair, agreements] = await Promise.all([listAdjustments(db, id), pairing(db, actor, id, now), myAgreements(db, actor, now)]);
  return (
    <div className="wrap py-9">
      <PageHead who="scribe" title="সুবিধা ও অনুমোদন">{e.exam}</PageHead>
      <Beside who="teacher">
      <EntryTabs id={id} now="/support" />
      <ScribePart entryId={id} data={pair} agreements={agreements} now={now} />
      <h2 className="mb-3 mt-10">অন্য সুবিধা</h2>
      <div className="mb-6"><Notice><p>প্রতিটি সুবিধার সিদ্ধান্ত আলাদা। একটি অনুমোদন হলে অন্যটি হয়েছে ধরে নেবেন না।</p></Notice></div>
      <ul className="grid gap-4 md:grid-cols-2">{keysOf(ADJUSTMENTS).map((k) => {
        const r = rows.find((x) => x.kind === k);
        return (
          <li key={k} className="card grid content-start gap-3"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[1.25rem]">{ADJUSTMENTS[k].label}</h3>{r && <Badge tone={r.state === "approved" ? "good" : r.state === "declined" ? "bad" : "warn"}>{DECISIONS[r.state]}{r.minutes ? `, ${toBangla(r.minutes)} মিনিট` : ""}</Badge>}</div>
            <p className="text-soft">{ADJUSTMENTS[k].why}</p>{r?.answer && <p>অফিস: {r.answer}</p>}
            {(!r || r.state === "declined") && <ActionForm action={ask} small tone="line" submit={<>{r ? "আবার চাই" : "এটি চাই"}<span className="sr-only">: {ADJUSTMENTS[k].label}</span></>} hidden={{ entryId: id, kind: k }} />}
            {r?.state === "asked" && <ActionForm action={ask} small tone="line" submit={<>আর লাগবে না<span className="sr-only">: {ADJUSTMENTS[k].label}</span></>} hidden={{ entryId: id, kind: k, drop: "yes" }} />}</li>
        );
      })}</ul>
      </Beside>
    </div>
  );
}
