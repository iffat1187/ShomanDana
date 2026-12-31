import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { KIND_SCENES } from "@/components/art/scenes";
import { BackToSchool } from "@/components/aid";
import { ClearDraft } from "@/components/draft";
import { ActionForm } from "@/components/form";
import { ResultCard } from "@/components/result-card";
import { ScribeList } from "@/components/scribe-list";
import { Badge, Facts, Notice, PageHead } from "@/components/ui";
import { showDay, showDayTime, taka, toBangla } from "@/domain/format";
import { findServices } from "@/domain/match";
import {
  AREAS, CASE_STATES, DECLINE_REASONS, FOLLOWUPS, KINDS, LANGUAGES, NEEDS, PERIODS, REFERRAL_STATES, SHARED_FIELDS, STUDENT_LEVELS,
} from "@/domain/options";
import { findScribes } from "@/domain/scribe";
import { allow, disallow } from "@/server/actions/support";
import { outcome, revoke } from "@/server/actions/family";
import { pageActor } from "@/server/auth";
import { listScribes, listServices } from "@/server/catalogue";
import { getDb } from "@/server/db";
import { isId, orMissing } from "@/server/form";
import { failedScribes, failedServices, getCase, type Attempt } from "@/server/requests";
import { HELPER_DAYS, caseHelp } from "@/server/support";
import { STATE_TONE } from "../page";

export const metadata: Metadata = { title: "অনুরোধের অবস্থা" };

function story(a: Attempt): [string, string][] {
  const lines: [string, string][] = [[showDayTime(a.sentAt), `আপনার সম্মতিতে ${a.orgName}-এ পাঠানো হয়েছে${a.scribeCode ? `, শ্রুতিলেখক ${a.scribeCode}` : ""}।`]];
  if (a.respondedAt && a.visitAt) lines.push([showDayTime(a.respondedAt), `প্রতিষ্ঠান সাক্ষাতের সময় দিয়েছে: ${showDayTime(a.visitAt)}।`]);
  if (a.respondedAt && a.reason) lines.push([showDayTime(a.respondedAt), `প্রতিষ্ঠান জানিয়েছে: ${DECLINE_REASONS[a.reason]}।`]);
  if (a.status === "revoked") lines.push([showDayTime(a.updatedAt), "আপনি অনুমতি তুলে নিয়েছেন। প্রতিষ্ঠান আর তথ্য খুলতে পারে না।"]);
  if (a.status === "expired") lines.push([showDayTime(a.updatedAt), "অনুমতির মেয়াদ বা প্রতিষ্ঠানের অনুমোদন শেষ, তাই অনুরোধটি বন্ধ হয়েছে।"]);
  if (a.status === "received") lines.push([showDayTime(a.updatedAt), "আপনি নিশ্চিত করেছেন সেবা শুরু হয়েছে।"]);
  if (a.status === "unmet") lines.push([showDayTime(a.updatedAt), "আপনি জানিয়েছেন সেবা শুরু হয়নি।"]);
  return lines;
}

export default async function CasePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string; widen?: string }> }) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const actor = await pageActor(`/cases/${id}`, "family");
  if (!isId(id)) notFound();
  const db = await getDb();
  const now = new Date();
  const c = await orMissing(getCase(db, actor, id, now));
  const { help, notes } = await caseHelp(db, actor, id, now);
  const last = c.attempts.at(-1)!;
  const late = c.state === "waiting" && last.dueAt < now;
  const active = c.state === "waiting" || c.state === "visit";

  const services = c.state === "needs_option" ? await listServices(db, c.kind) : [];
  const widen = q.widen === "1";
  const options = findServices(services, c, now, { widen, exclude: failedServices(c) })
    .filter(({ service, result }) => c.kind !== "scribe" || (result.group === "now" && c.language && service.languages.includes(c.language)));
  const school = c.kind === "scribe" ? options[0]?.service : undefined;
  const scribes = school && c.examOn && c.language && c.level
    ? findScribes(await listScribes(db, services.find((s) => s.id === school.id)!.branchId), { examOn: c.examOn, language: c.language, level: c.level }, failedScribes(c)) : [];

  const Scene = KIND_SCENES[c.kind];
  return (
    <div className="wrap py-9">
      {q.sent && <ClearDraft aid={q.sent === "aid"} />}
      {q.sent === "aid" && <div className="mb-5"><Notice tone="good" title="ফি সহায়তার প্রশ্নটি আলাদা অনুরোধ হিসেবে গেছে"><p>স্কুলের বাছাই বদলায়নি। সহায়তা নিশ্চিত না হওয়া পর্যন্ত স্কুলের খরচ আগের মতোই ধরা হবে।</p><BackToSchool /></Notice></div>}
      <PageHead title={KINDS[c.kind].label} aside={<Link href="/cases" className="link">সব অনুরোধ</Link>}><Badge tone={STATE_TONE[c.state]}>{CASE_STATES[c.state]}</Badge></PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div className="grid gap-6">
          <section className="card grid gap-4 !border-2 !border-teal" aria-labelledby="now">
            <h2 id="now">এখন কী করবেন?</h2>
            {c.state === "waiting" && (late
              ? <Notice tone="warn" title={`${last.orgName} সময়মতো উত্তর দেয়নি`}><p>উত্তরের সময় ছিল {showDayTime(last.dueAt)} পর্যন্ত। আরও অপেক্ষা করতে পারেন, অথবা অনুমতি তুলে নিয়ে অন্য প্রতিষ্ঠান বাছতে পারেন।</p></Notice>
              : <p>অনুরোধ পৌঁছেছে <strong>{last.orgName}</strong>-এর তালিকায়। {showDayTime(last.dueAt)}-এর মধ্যে উত্তর দেওয়ার কথা। এখন আপনার কিছু করতে হবে না।</p>)}
            {c.state === "visit" && last.visitAt && (
              <>
                <p className="text-[1.1rem]">সাক্ষাৎ: <strong>{showDayTime(last.visitAt)}</strong>, {last.orgName}</p>
                <p className="text-soft">{last.visitNote}</p>
                <p>সাক্ষাতের সময় পাওয়া মানেই সেবা শুরু নয়। যাওয়ার পর এখানে জানান কী হলো।</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ActionForm action={outcome} submit="সেবা শুরু হয়েছে" hidden={{ caseId: c.id, referralId: last.id, version: last.version, outcome: "started" }} />
                  <ActionForm action={outcome} submit="এখনো পাইনি" tone="line" hidden={{ caseId: c.id, referralId: last.id, version: last.version, outcome: "not_started" }} />
                </div>
              </>
            )}
            {c.state === "needs_option" && (
              <>
                <p>{last.status === "declined" ? `${last.orgName} জানিয়েছে: ${DECLINE_REASONS[last.reason!]}।` : `${last.orgName}-এর অনুরোধ বন্ধ হয়েছে।`} আপনার প্রয়োজন একই রেখে অন্যটি বেছে নিন। নতুন প্রতিষ্ঠান আগের উত্তর দেখবে না।</p>
                {c.kind === "scribe" && school
                  ? <ScribeList found={scribes} href={(s) => `/apply/${school.id}?case=${c.id}&scribe=${s}`} />
                  : options.map((m) => <ResultCard key={m.service.id} match={m} action={m.result.group === "now" ? "এটি বেছে নিন" : "বিস্তারিত দেখুন"} href={m.result.group === "now" ? `/apply/${m.service.id}?case=${c.id}` : `/services/${m.service.id}`} />)}
                {c.kind === "scribe" && school && !scribes.some((s) => !s.reasons.length) && <Link className="btn btn-line" href={`/apply/${school.id}?case=${c.id}`}>স্কুলকে একজন খুঁজে দিতে বলুন</Link>}
                {!options.length && <Notice tone="warn" title="এই এলাকায় আর মিল নেই"><p>প্রয়োজনীয় সুবিধা বাদ না দিয়ে সব এলাকায় খুঁজতে পারেন।</p></Notice>}
                {!widen && !options.some((o) => o.result.group === "now") && <Link href={`/cases/${c.id}?widen=1`} className="btn btn-main justify-self-start">সব এলাকায় খুঁজুন</Link>}
              </>
            )}
            {c.state === "started" && <Notice tone="good" title={`সেবা শুরু হয়েছে ${c.startedAt ? showDay(c.startedAt) : ""}`}><p>আপনার নিশ্চিতকরণেই এটি সফল হিসেবে গোনা হলো। অন্য প্রয়োজন থাকলে নতুন অনুরোধ করুন।</p></Notice>}
          </section>

          <section className="card" aria-labelledby="history"><h2 id="history">যা যা হয়েছে</h2>
            <ol className="mt-4 grid gap-6">
              {c.attempts.map((a, i) => (
                <li key={a.id}>
                  <div className="flex flex-wrap items-center gap-2"><h3>{toBangla(i + 1)}. {a.orgName}</h3><Badge tone={a.status === "received" ? "good" : a.status === "sent" ? "plain" : a.status === "offered" ? "warn" : "bad"}>{REFERRAL_STATES[a.status]}</Badge></div>
                  <ol className="mt-2 grid gap-2 border-s-2 border-line ps-4">
                    {story(a).map(([when, text]) => <li key={text}><p>{text}</p><p className="text-[.9rem] text-soft">{when}</p></li>)}
                  </ol>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="grid gap-6">
          <section className="card grid gap-3 overflow-hidden" aria-labelledby="need"><div className="-mx-5 -mt-5 aspect-[400/170]"><Scene /></div><h2 id="need">আপনার প্রয়োজন</h2>
            <Facts rows={[
              ["বয়স", `${toBangla(c.age)} বছর`], ["এলাকা", AREAS[c.area]], ["সুবিধা", c.needs.map((n) => NEEDS[n]).join(", ") || "কোনোটি বাছা হয়নি"],
              ...(c.kind === "scribe"
                ? [["পরীক্ষা", showDay(c.examOn!)], ["শ্রেণি", STUDENT_LEVELS[c.level!]], ["লেখার ভাষা", LANGUAGES[c.language!]]] as [string, string][]
                : [["বাজেট", c.budget === null ? "বলা হয়নি" : `${PERIODS[c.period]} ${taka(c.budget)}`]] as [string, string][]),
            ]} />
          </section>
          <section className="card grid gap-3" aria-labelledby="who"><h2 id="who">এখন কে কী দেখতে পারে</h2>
            {active ? (
              <>
                <p><strong>{last.orgName}</strong> দেখতে পারে: {last.fields.map((f) => SHARED_FIELDS[f]).join(", ")}।</p>
                <p className="text-soft">সম্মতির মেয়াদ {showDay(last.expiresAt)} পর্যন্ত।</p>
                <details><summary className="btn btn-risk btn-small w-fit">অনুমতি তুলে নিন</summary>
                  <div className="mt-3 grid gap-3"><p>তুলে নিলে প্রতিষ্ঠান সঙ্গে সঙ্গে তথ্য খোলার সুযোগ হারাবে আর অনুরোধটি বন্ধ হবে। আগে যা পড়া হয়েছে তা মুছে ফেলা যায় না।</p>
                    <ActionForm action={revoke} tone="risk" submit="হ্যাঁ, তুলে নিন" confirm="আমি বুঝেছি" hidden={{ referralId: last.id, version: last.version }} /></div>
                </details>
              </>
            ) : <p>এখন কোনো প্রতিষ্ঠান আপনার তথ্য খুলতে পারে না।</p>}
          </section>
          <section className="card grid gap-3" aria-labelledby="helper"><h2 id="helper">সমাজকর্মীর সাহায্য</h2>
            {help ? (
              <>
                <p><strong>{help.worker}</strong> {showDay(help.until)} পর্যন্ত এই অনুরোধের অবস্থা দেখতে ও খোঁজ রাখতে পারবেন। আপনার হয়ে সম্মতি দিতে পারবেন না।</p>
                <ActionForm action={disallow} tone="line" small submit="সাহায্য বন্ধ করুন" hidden={{ caseId: c.id }} />
              </>
            ) : (
              <details><summary className="btn btn-line btn-small w-fit">সাহায্য নিন</summary>
                <div className="mt-3 grid gap-3"><p>একজন সমাজকর্মী {toBangla(HELPER_DAYS)} দিন বয়সের পরিসর, দরকারি সুবিধা ও অনুরোধের অবস্থা দেখবেন। যেকোনো সময় বন্ধ করা যায়।</p>
                  <ActionForm action={allow} submit="অনুমতি দিন" confirm="এটুকু দেখাতে রাজি" hidden={{ caseId: c.id }} /></div>
              </details>
            )}
            {notes.length > 0 && <ul className="grid gap-2 border-s-2 border-line ps-4">{notes.map((n) => <li key={n.id}><p>{FOLLOWUPS[n.kind]}{n.note && `: ${n.note}`}</p><p className="text-[.9rem] text-soft">{showDayTime(n.at)}</p></li>)}</ul>}
          </section>
        </div>
      </div>
    </div>
  );
}
