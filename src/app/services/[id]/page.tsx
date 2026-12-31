import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { KIND_SCENES } from "@/components/art/scenes";
import { Reasons, fee } from "@/components/result-card";
import { Badge, Facts, Notice, PageHead } from "@/components/ui";
import { showDay, toBangla } from "@/domain/format";
import { assess, currentCapacity } from "@/domain/match";
import { AREAS, KINDS, LANGUAGES, NEEDS, keysOf, type Language } from "@/domain/options";
import { currentActor } from "@/server/auth";
import { getService } from "@/server/catalogue";
import { getDb } from "@/server/db";
import { isId } from "@/server/form";

export const metadata: Metadata = { title: "সেবার বিস্তারিত" };

const CAPACITY = { open: "আসন আছে", waitlist: "অপেক্ষমাণ তালিকা চলছে", closed: "আসন নেই", unknown: "জানা নেই" };

export default async function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = isId(id) ? await getService(await getDb(), id) : null;
  if (!s) notFound();
  const actor = await currentActor();
  const now = new Date();
  // The child's age is checked on the next page, so it is left out here.
  const verdict = assess(s, { kind: s.kind, age: s.minAge, area: s.area, needs: [], budget: null, period: s.feePeriod }, now);
  const open = verdict.group === "now";
  const unknown = keysOf(NEEDS).filter((n) => !s.supports.includes(n) && !s.missing.includes(n));
  const Scene = KIND_SCENES[s.kind];
  return (
    <div className="wrap py-9">
      <PageHead title={s.title}>{s.orgName}, {s.branchLabel} · {KINDS[s.kind].label}</PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_21rem]">
        <div className="grid gap-6">
          <section className="card grid gap-4"><p className="text-[1.08rem]">{s.summary}</p>
            <Facts rows={[
              ["বয়স", `${toBangla(s.minAge)} থেকে ${toBangla(s.maxAge)} বছর`], ["খরচ", fee(s)], ["সময়", s.schedule], ["এলাকা", AREAS[s.area]],
              ["ভাষা", s.languages.map((l) => LANGUAGES[l as Language] ?? l).join(", ")],
              ["আসন", `${CAPACITY[currentCapacity(s, now)]}, ${showDay(s.capacityAt)}-এর তথ্য`],
            ]} />
          </section>
          <section className="card grid gap-3"><h2>সুবিধা</h2>
            <ul className="flex flex-wrap gap-2">
              {s.supports.map((n) => <li key={n}><Badge tone="good">{NEEDS[n]} আছে</Badge></li>)}
              {s.missing.map((n) => <li key={n}><Badge tone="bad">{NEEDS[n]} নেই</Badge></li>)}
            </ul>
            {unknown.length > 0 && <p className="text-soft">জানা নেই: {unknown.map((n) => NEEDS[n]).join(", ")}। দরকার হলে যাওয়ার আগে জেনে নিন।</p>}
          </section>
          <section className="card grid gap-3"><h2>যাওয়ার আগে</h2><p>{s.visitNote}</p>
            <Facts rows={[["যোগাযোগ", s.contactHint], ["শৌচাগারের প্রবেশপথ", "জানা নেই, আগে জেনে নিন"]]} />
          </section>
        </div>
        <aside className="card grid gap-4 overflow-hidden lg:sticky lg:top-4">
          <div className="-mx-5 -mt-5 aspect-[400/200]"><Scene /></div>
          <h2>এখন অনুরোধ করা যাবে?</h2>
          <Reasons result={{ ...verdict, fits: open ? ["প্রতিষ্ঠান ও সেবার প্রমাণ যাচাই করা", "আসনের তথ্য সাম্প্রতিক"] : [] }} />
          {!open && <Notice tone="warn"><p>এই অবস্থায় অনুরোধ পাঠানো বন্ধ।</p></Notice>}
          {open && (!actor || actor.role === "family") && (
            <Link href={`/apply/${s.id}`} className="btn btn-main">এই সেবায় অনুরোধ করুন<ArrowRight aria-hidden className="size-5" /></Link>
          )}
          {open && s.kind === "scribe" && <Link href="/scribes" className="btn btn-line">আগে শ্রুতিলেখক দেখুন</Link>}
          <Link href="/#find" className="link">অন্য সেবা দেখুন</Link>
          {s.check && <p className="border-t border-line pt-3 text-[.93rem] text-soft">প্রমাণ দেখা হয়েছে {showDay(s.check.checkedAt)}, মেয়াদ {showDay(s.check.validUntil)} পর্যন্ত। যাচাইয়ের আওতা: {s.check.scope}।</p>}
        </aside>
      </div>
    </div>
  );
}
