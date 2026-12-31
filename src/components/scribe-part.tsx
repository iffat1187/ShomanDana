import { BookingBadge } from "@/components/duty";
import { AgreementLink } from "@/components/agreement";
import { SelectField, TextArea, Choices } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Notice } from "@/components/ui";
import { showDay, showDayTime, toBangla } from "@/domain/format";
import { LANGUAGES, SCRIBE_LEVELS } from "@/domain/options";
import { EXERCISES, PAIR_ROLES, SKILLS } from "@/domain/pairing";
import { askChange, handover, meetingDone, nominate } from "@/server/actions/scribes";
import type { AgreementLine } from "@/server/agreements";
import type { pairing } from "@/server/scribes";

/** The candidate's view of who may write for them, paper by paper. */
export function ScribePart({ entryId, data, now, agreements }: { entryId: string; agreements: AgreementLine[]; data: Awaited<ReturnType<typeof pairing>>; now: Date }) {
  const { papers, nomination, bookings, gaps, meetings, changeAsked, choices } = data;
  if (!papers.length) return null;
  const names = Object.fromEntries(choices.map((c) => [c.id, `${c.code}, ${SCRIBE_LEVELS[c.level]}, ${c.languages.map((l) => LANGUAGES[l]).join(" ও ")}`]));
  return (
    <section aria-labelledby="scribe" className="grid gap-5"><div><h2 id="scribe">শ্রুতিলেখক</h2>{papers[0]!.extra > 0 && <p className="text-soft">সবাইকে বাড়তি {toBangla(papers[0]!.extra)} মিনিটসহ পুরো সময়ের জন্য বলা হয়।</p>}</div>
      <details className="card" open={!nomination}><summary className="font-bold">{nomination ? "পছন্দ বদলান" : "কাকে চান জানান"}</summary>
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <ActionForm action={nominate} submit="অফিসে জানান" hidden={{ entryId }}>
            <SelectField label="প্রধান শ্রুতিলেখক" name="primaryId" empty="এখনো ঠিক করিনি" options={names} defaultValue={nomination?.primaryId ?? ""} />
            <SelectField label="বিকল্প, তিনি না এলে" name="standbyId" empty="পরে ঠিক করব" options={names} defaultValue={nomination?.standbyId ?? ""} />
            <Choices legend="নিজে খুঁজে না পেলে" name="officeHelp" options={{ yes: "অফিস কাউকে ঠিক করে দিক" }} chosen={nomination?.officeHelp ? ["yes"] : []} />
          </ActionForm>
          <div><h3 className="mb-2">কে কোন পরীক্ষায় পারবেন</h3>
            <ul className="grid gap-3">{choices.map((c) => <li key={c.id} className="border-b border-line pb-3 last:border-0"><p><strong>{c.code}</strong> · {SCRIBE_LEVELS[c.level]}{c.skills.length > 0 && ` · ${c.skills.map((s) => SKILLS[s]).join(", ")}`}</p>
              <p className="mt-1 flex flex-wrap gap-1.5">{c.papers.map((p) => <Badge key={p.subject} tone={p.match.blocks.length ? "bad" : p.match.review.length ? "warn" : "good"}>{p.subject}: {p.match.blocks[0] ?? (p.match.review.length ? "অফিস দেখবে" : "মিলেছে")}</Badge>)}</p></li>)}</ul></div>
        </div>
      </details>
      {nomination && <ul className="grid gap-4">{papers.map((p) => {
        const own = bookings.filter((b) => b.entryPaperId === p.entryPaperId && ["invited", "accepted", "approved"].includes(b.state));
        const gap = gaps.find((g) => g.entryPaperId === p.entryPaperId);
        return (
          <li key={p.entryPaperId} className="card grid gap-4"><h3 className="text-[1.25rem]">{p.title} <span className="text-base font-normal text-soft">{showDay(p.reportAt)}</span></h3>
            {gap && <Notice tone="bad" title="এখন শ্রুতিলেখক নেই, পরীক্ষা ঠিক আছে"><p>{gap.note}</p><p>দায়িত্বে: <strong>{gap.officer}</strong>। পরের খবর: <strong>{showDayTime(gap.nextUpdateAt)}</strong>{gap.nextUpdateAt < now && ", সময় পেরিয়েছে, সহায়তা ডেস্কে বলুন"}।</p></Notice>}
            {!own.length && !gap && <p className="text-soft">অফিস এখনো কাউকে আমন্ত্রণ পাঠায়নি।</p>}
            {own.map((b) => {
              const m = meetings.find((x) => x.bookingId === b.id);
              return (
                <div key={b.id} className="grid gap-3 border-t border-line pt-3"><p className="flex flex-wrap items-center justify-between gap-2"><span><strong>{PAIR_ROLES[b.role]}:</strong> {b.scribe}</span><BookingBadge state={b.state} /></p>
                  {b.handoverAt && !b.candidateYesAt && <div className="rounded-xl border-2 border-amber p-4"><p className="mb-3 font-bold">{b.scribe} এখন প্রধান হিসেবে লিখবেন?</p><ActionForm action={handover} small submit="জানান" hidden={{ id: b.id }}><Choices legend="আপনার উত্তর" name="answer" type="radio" options={{ yes: "রাজি", no: "অন্য কাউকে চাই" }} /></ActionForm></div>}
                  {b.handoverAt && b.candidateYesAt && <Notice><p>আপনি রাজি হয়েছেন। শ্রুতিলেখকের উত্তর বাকি।</p></Notice>}
                  {m && <Notice tone={m.doneAt ? "good" : "plain"} title={m.doneAt ? "অনুশীলন হয়েছে" : `অনুশীলন ${showDayTime(m.at)}`}><p>{EXERCISES[m.exercise]}। {m.place}, তত্ত্বাবধানে {m.supervisor}।</p>{!m.doneAt && m.at <= now && <div className="mt-2"><ActionForm action={meetingDone} small tone="line" submit="অনুশীলন হয়েছে" hidden={{ id: b.id }} /></div>}</Notice>}
                  {b.state === "approved" && <AgreementLink a={agreements.find((a) => a.bookingId === b.id)} />}
                  {changeAsked.includes(b.id) ? <p className="text-soft">বদলের কথা অফিস জেনেছে। শ্রুতিলেখককে জানানো হয়নি।</p> : b.state === "approved" && (
                    <details><summary className="btn btn-line btn-small w-fit">গোপনে বদল চাই<span className="sr-only">: {p.title}, {PAIR_ROLES[b.role]}</span></summary><ActionForm className="mt-3 grid gap-3" action={askChange} tone="line" submit="শুধু অফিসকে জানান" hidden={{ id: b.id }}><TextArea id={`r${b.id}`} label="কেন বদলাতে চান" name="reason" rows={2} hint="শ্রুতিলেখক এটি কখনো দেখবেন না" /></ActionForm></details>)}
                </div>
              );
            })}
          </li>
        );
      })}</ul>}
    </section>
  );
}
