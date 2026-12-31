import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BranchMap } from "@/components/branch-map";
import { CompareButton } from "@/components/compare";
import { RequestLink } from "@/components/request-link";
import { KIND_SCENES } from "@/components/art/scenes";
import { SaveButton } from "@/components/save-button";
import { SelectField, TextArea } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Reasons, fee } from "@/components/result-card";
import { Badge, Facts, Notice, PageHead } from "@/components/ui";
import { showDay, toBangla } from "@/domain/format";
import { serviceAvailability, currentCapacity } from "@/domain/match";
import { AREAS, CORRECTION_FIELDS, CORRECTION_STATES, KINDS, LANGUAGES, NEEDS, keysOf, type Language } from "@/domain/options";
import { correct } from "@/server/actions/support";
import { currentActor } from "@/server/auth";
import { getService } from "@/server/catalogue";
import { getDb } from "@/server/db";
import { viewer } from "@/server/family";
import { isId } from "@/server/form";
import { doubtedFields, myCorrections } from "@/server/support";

export const metadata: Metadata = { title: "সেবার বিস্তারিত" };

const CAPACITY = { open: "আসন আছে", waitlist: "অপেক্ষমাণ তালিকা চলছে", closed: "আসন নেই", unknown: "জানা নেই" };

export default async function ServicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ save?: string }> }) {
  const { id } = await params;
  const db = await getDb();
  const s = isId(id) ? await getService(db, id) : null;
  if (!s) notFound();
  const actor = await currentActor();
  const now = new Date();
  const family = actor?.role === "family" ? actor : null;
  const me = await viewer(db, actor), confirmSave = (await searchParams).save && family && !(s.id in me.saved);
  const [doubted, mine] = await Promise.all([doubtedFields(db, s.id), family ? myCorrections(db, family, s.id) : []]);
  const verdict = serviceAvailability(s, now);
  const open = verdict.group === "now";
  const unknown = keysOf(NEEDS).filter((n) => !s.supports.includes(n) && !s.missing.includes(n));
  const Scene = KIND_SCENES[s.kind];
  return (
    <div className="wrap py-9">
      <PageHead title={s.title}>{s.orgName}, {s.branchLabel} · {KINDS[s.kind].label}</PageHead>
      {confirmSave && <div className="mb-5"><Notice title="প্রবেশ হয়েছে, এখনো সংরক্ষণ হয়নি"><p>রাখতে চাইলে এই পেজের “সেবা সংরক্ষণ করুন” চাপুন।</p></Notice></div>}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_21rem]">
        <div className="grid gap-6">
          <section className="card grid gap-4"><p className="text-[1.08rem]">{s.summary}</p>
            <Facts rows={[
              ["বয়স", `${toBangla(s.minAge)} থেকে ${toBangla(s.maxAge)} বছর`], ["খরচ", fee(s)], ["সময়", s.schedule], ["এলাকা", AREAS[s.area]],
              ["ভাষা", s.languages.map((l) => LANGUAGES[l as Language] ?? l).join(", ")],
              ["আসন", `${CAPACITY[currentCapacity(s, now)]}, ${showDay(s.capacityAt)}-এর তথ্য`],
            ]} />
            {doubted.length > 0 && <Notice tone="warn" title="কিছু তথ্য বদলেছে"><p>যাচাইকারী দেখেছেন {doubted.map((f) => CORRECTION_FIELDS[f]).join(" ও ")} নিয়ে লেখা তথ্য পুরোনো। প্রতিষ্ঠান নতুন তথ্য দেওয়া পর্যন্ত আগে জেনে নিন।</p></Notice>}
          </section>
          <section className="card grid gap-3"><h2>সুবিধা</h2>
            <ul className="flex flex-wrap gap-2">
              {s.supports.map((n) => <li key={n}><Badge tone="good">{NEEDS[n]} আছে</Badge></li>)}
              {s.missing.map((n) => <li key={n}><Badge tone="bad">{NEEDS[n]} নেই</Badge></li>)}
            </ul>
            {unknown.length > 0 && <p className="text-soft">জানা নেই: {unknown.map((n) => NEEDS[n]).join(", ")}। দরকার হলে যাওয়ার আগে জেনে নিন।</p>}
          </section>
          <section className="card grid gap-3"><h2>যাওয়ার আগে</h2><p>{s.visitNote}</p>
            <Facts rows={[["ঢোকার পথ", s.entrance ?? "জানা নেই, আগে জেনে নিন"], ["যাওয়ার রাস্তা", s.route ?? "জানা নেই, আগে জেনে নিন"], ["শৌচাগার", s.toilet ?? "জানা নেই, আগে জেনে নিন"], ["যোগাযোগ", s.contactHint]]} />
            {s.point && <details><summary className="link w-fit">মানচিত্রে এলাকা দেখুন</summary><div className="mt-3"><BranchMap label={`${s.orgName}-এর মানচিত্র`} className="h-[16rem]" places={[{ id: s.branchId, point: s.point, title: s.orgName, note: `${s.branchLabel}, ${AREAS[s.area]}` }]} /></div></details>}
            {s.accessCheckedOn && <p className="text-[.93rem] text-soft">ঢোকার পথ ও রাস্তা দেখা হয়েছে {showDay(s.accessCheckedOn)}</p>}
          </section>
          <section className="card grid gap-3"><h2>কোনো তথ্য ভুল?</h2>
            {family ? (
              <>
                {mine.map((k) => <div key={k.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2"><p><strong>{CORRECTION_FIELDS[k.field]}:</strong> {k.detail}{k.answer && <span className="block text-soft">উত্তর: {k.answer}</span>}</p><Badge tone={k.state === "open" ? "warn" : "good"}>{CORRECTION_STATES[k.state]}</Badge></div>)}
                <details><summary className="btn btn-line btn-small w-fit">ঠিক তথ্য জানান</summary>
                  <ActionForm className="mt-4 grid gap-4" action={correct} submit="যাচাইকারীকে পাঠান" hidden={{ serviceId: s.id }} resetOnOk>
                    <SelectField label="কোন তথ্য" name="field" empty="বেছে নিন" options={CORRECTION_FIELDS} />
                    <TextArea label="ঠিক তথ্য কী" name="detail" hint="শুধু যাচাইকারী পড়বেন। নাম বা ফোন লিখবেন না।" />
                  </ActionForm>
                </details>
                <Link href="/report" className="link">গুরুতর সমস্যা গোপনে জানান</Link>
              </>
            ) : <p>পরিবারের অ্যাকাউন্ট থেকে গোপনে জানানো যায়। একজন যাচাইকারী দেখেন, আর যাচাইয়ের আগে এই পেজ বদলায় না। {!actor && <Link href={`/login?next=/services/${s.id}`} className="link">প্রবেশ করুন</Link>}</p>}
          </section>
        </div>
        <aside className="card grid gap-4 overflow-hidden lg:sticky lg:top-4">
          <div className="-mx-5 -mt-5 aspect-[400/200]"><Scene /></div>
          <h2>এখন অনুরোধ করা যাবে?</h2>
          <Reasons result={{ ...verdict, fits: open ? ["প্রতিষ্ঠান ও সেবার প্রমাণ যাচাই করা", "আসনের তথ্য সাম্প্রতিক"] : [] }} />
          {!open && <Notice tone="warn"><p>এই অবস্থায় অনুরোধ পাঠানো বন্ধ।</p></Notice>}
          {open && (!actor || actor.role === "family") && (
            <RequestLink service={s} />
          )}
          {open && s.kind === "scribe" && <Link href={`/scribes?branch=${s.branchId}`} className="btn btn-line">আগে শ্রুতিলেখক দেখুন</Link>}
          {me.who && <SaveButton service={s} guest={me.who === "guest"} start={me.saved[s.id]} />}
          {me.who && <CompareButton service={{ id: s.id, title: s.title, kind: s.kind }} />}
          <Link href="/#find" className="link">অন্য সেবা দেখুন</Link>
          {s.check && <p className="border-t border-line pt-3 text-[.93rem] text-soft">প্রমাণ দেখা হয়েছে {showDay(s.check.checkedAt)}, মেয়াদ {showDay(s.check.validUntil)} পর্যন্ত। যাচাইয়ের আওতা: {s.check.scope}।</p>}
        </aside>
      </div>
    </div>
  );
}
