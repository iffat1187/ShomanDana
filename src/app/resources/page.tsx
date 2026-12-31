import type { Metadata } from "next";
import Link from "next/link";
import { Check, CupSoda, Hand, HeartCrack, LifeBuoy, Soup, Toilet, X } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { ReadAloud } from "@/components/read-aloud";
import { Beside, Badge, Empty, PageHead } from "@/components/ui";
import { showDay, toBangla } from "@/domain/format";
import { RESOURCE_FORMATS, keysOf, type ResourceFormat } from "@/domain/options";
import { getDb } from "@/server/db";
import { heldBackResources, listResources, type Resource } from "@/server/support";

export const metadata: Metadata = { title: "শেখার উপকরণ" };
export const dynamic = "force-dynamic";

const PICTURES = { water: CupSoda, food: Soup, toilet: Toilet, help: LifeBuoy, pain: HeartCrack, stop: Hand, yes: Check, no: X };

function Body({ r }: { r: Resource }) {
  const lines = r.body.split("\n");
  if (r.format === "picture") return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{lines.map((l) => { const [key, label] = l.split("|"); const Icon = PICTURES[key as keyof typeof PICTURES] ?? Check;
      return <li key={l} className="grid justify-items-center gap-2 rounded-xl border-2 border-teal p-4 text-center"><Icon aria-hidden className="size-12 text-teal" strokeWidth={1.75} /><span className="text-[1.1rem] font-bold">{label}</span></li>; })}</ul>
  );
  if (r.format === "braille") return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">{lines.map((l) => { const [n, cells] = l.split("|"); return <li key={l} className="rounded-xl bg-mint p-3 text-center"><span aria-hidden className="block text-4xl leading-tight">{cells}</span><span className="font-bold">{n}</span></li>; })}</ul>
  );
  return <div className="grid gap-2 text-[1.15rem] leading-loose">{lines.map((l) => <p key={l}>{l}</p>)}</div>;
}

export default async function Resources({ searchParams }: { searchParams: Promise<{ format?: string }> }) {
  const { format } = await searchParams;
  const chosen = keysOf(RESOURCE_FORMATS).find((f) => f === format) as ResourceFormat | undefined;
  const db = await getDb();
  const now = new Date();
  const [items, held] = await Promise.all([listResources(db, chosen, now), heldBackResources(db, now)]);
  return (
    <div className="wrap py-9">
      <PageHead who="materials" title="শেখার উপকরণ" aside={<PrintButton />}>পড়ে, দেখে, ছুঁয়ে বা শুনে শেখার জিনিস। শুধু পর্যালোচনা করা ও ব্যবহারের অনুমতি থাকা উপকরণ এখানে খোলে।</PageHead>
      <Beside who="reentry">
      <nav aria-label="কীভাবে শিখবেন" className="no-print mb-6 flex flex-wrap gap-2">
        {[["", "সব"], ...Object.entries(RESOURCE_FORMATS)].map(([k, v]) => <Link key={k} href={k ? `/resources?format=${k}` : "/resources"} aria-current={(chosen ?? "") === k ? "page" : undefined} className={`btn btn-small ${(chosen ?? "") === k ? "btn-main" : "btn-line"}`}>{v}</Link>)}
      </nav>
      {!items.length && <Empty title="এই ধরনের উপকরণ এখন নেই" />}
      <div className="grid gap-6">
        {items.map((r) => (
          <article key={r.id} className="card grid gap-4 break-inside-avoid">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2>{r.title}</h2><Badge>{RESOURCE_FORMATS[r.format]}</Badge></div>
            {(r.format === "easy" || r.format === "audio") && <ReadAloud text={r.body.replaceAll("\n", " ")} />}
            <Body r={r} />
            <p className="border-t border-line pt-3 text-[.93rem] text-soft">{r.source} · পর্যালোচনা {showDay(r.reviewedOn)}</p>
          </article>
        ))}
      </div>
      {held > 0 && <p className="mt-6 text-soft">আরও {toBangla(held)}টি উপকরণ দেখানো হচ্ছে না, কারণ ব্যবহারের অনুমতি স্পষ্ট নয় বা পর্যালোচনার মেয়াদ শেষ।</p>}
      </Beside>
    </div>
  );
}
