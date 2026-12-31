import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyForm } from "@/components/apply-form";
import { Notice, PageHead } from "@/components/ui";
import { addDays, dhakaDay, toBangla } from "@/domain/format";
import { serviceAvailability } from "@/domain/match";
import { pageActor } from "@/server/auth";
import { getService, listScribes } from "@/server/catalogue";
import { getDb } from "@/server/db";
import { isId, orMissing } from "@/server/form";
import { getCase } from "@/server/requests";

export const metadata: Metadata = { title: "কী তথ্য যাবে?" };

export default async function Apply({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ case?: string; scribe?: string; for?: string }> }) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const query = new URLSearchParams(Object.entries(q).filter(([, v]) => isId(v)) as [string, string][]).toString();
  const actor = await pageActor(`/apply/${id}${query ? `?${query}` : ""}`, "family");
  if (!isId(id)) notFound();
  const db = await getDb();
  const now = new Date();
  const service = await getService(db, id);
  if (!service) notFound();
  const availability = serviceAvailability(service, now);
  const current = isId(q.case) ? await orMissing(getCase(db, actor, q.case, now)) : null;
  const scribe = isId(q.scribe) && service.kind === "scribe" ? (await listScribes(db, service.branchId)).find((s) => s.id === q.scribe) : undefined;
  // Set when a family asks about fee help for a school it could not afford.
  const school = !current && service.kind === "fee_help" && isId(q.for) ? await getService(db, q.for) : null;
  return (
    <div className="wrap py-9">
      <PageHead who="school" title="কী তথ্য যাবে?">{service.orgName}, {service.title}</PageHead>
      {/* A scribe from another school is never carried over, not even by a changed address. */}
      {q.scribe && !scribe && <div className="mb-5"><Notice tone="warn" title="বেছে নেওয়া শ্রুতিলেখক এই স্কুলের নন"><p>তাঁকে এই অনুরোধে রাখা হয়নি। <Link href="/scribes" className="link">আবার শ্রুতিলেখক দেখুন</Link>, অথবা স্কুলকেই একজন খুঁজে দিতে বলুন।</p></Notice></div>}
      <ApplyForm
        service={{ id: service.id, kind: service.kind, org: service.orgName, branch: service.branchLabel, minAge: service.minAge, maxAge: service.maxAge,
          languages: service.languages, feeBdt: service.feeBdt, feePeriod: service.feePeriod }}
        unavailable={availability.blocks[0] ?? availability.asks[0]}
        scribe={scribe && { id: scribe.id, code: scribe.code }} tomorrow={addDays(dhakaDay(now), 1)} until={addDays(dhakaDay(now), 30)}
        aidFor={school ? { id: school.id, title: school.title } : undefined}
        existing={current && {
          caseId: current.id, age: toBangla(current.age), area: current.area, needs: current.needs, budget: current.budget === null ? "" : toBangla(current.budget),
          period: current.period, examOn: current.examOn ?? "", language: current.language ?? "", level: current.level ?? "",
        }} />
    </div>
  );
}
