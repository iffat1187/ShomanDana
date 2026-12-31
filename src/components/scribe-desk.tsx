import { AgreementBadge, CompareTable } from "@/components/agreement";
import { BookingBadge } from "@/components/duty";
import { Choices, SelectField, TextArea, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Empty, Notice } from "@/components/ui";
import { finishOf } from "@/domain/exam";
import { showDay, showDayTime, showTime, toBangla, toDhakaInput } from "@/domain/format";
import { LANGUAGES, SCRIBE_LEVELS } from "@/domain/options";
import { EXERCISES, PAIR_ROLES, type PairRole } from "@/domain/pairing";
import { decide, end, gap as saveGap, invite, invitePlan, meeting, startHandover } from "@/server/actions/scribes";
import { open as openAgreement } from "@/server/actions/agreements";
import type { OfficeAgreement } from "@/server/agreements";
import type { Booking, Case, LogRow } from "@/server/scribes";

const live = (b: Booking) => ["invited", "accepted", "approved"].includes(b.state);
const roleOf = (c: Case, role: PairRole) => c.bookings.find((b) => b.role === role && live(b));
/** Something here waits for the office, not for a scribe or the candidate. */
export function needsOffice(c: Case) {
  return Boolean(c.gap) || c.changes.length > 0 || !roleOf(c, "primary") || c.bookings.some((b) => b.state === "accepted");
}
const EVENTS: Record<string, string> = { invited: "আমন্ত্রণ", accepted: "রাজি", declined: "পারবেন না", withdrawn: "দায়িত্ব ছাড়া", approved: "অনুমোদন", returned: "আবার উত্তর চাওয়া", refused: "অনুমোদন নয়", ended: "জুটি শেষ", reopened: "সময় বা জায়গা বদল", handover_asked: "বিকল্পকে প্রধান করার প্রস্তাব", handover_yes: "প্রস্তাবে রাজি", handover_no: "প্রস্তাবে রাজি নন", handover_done: "বিকল্প এখন প্রধান" };

export function ScribeDesk({ cases, history, agreements }: { cases: Case[]; history: LogRow[]; agreements: OfficeAgreement[] }) {
  if (!cases.length) return <Empty title="কেউ শ্রুতিলেখক চাননি"><p>পরীক্ষার্থী পছন্দ জানালে এখানে আসবে।</p></Empty>;
  const papers = [...new Set(cases.map((c) => c.paperId))].map((id) => cases.filter((c) => c.paperId === id));
  return (
    <div className="grid gap-10">{papers.map((group) => {
      const p = group[0]!;
      const plan = group.filter((c) => c.plan.primary);
      const without = group.filter((c) => !c.plan.primary && !c.bookings.some(live));
      const code = (c: Case, id: string) => c.suggestions.find((s) => s.scribe.id === id)!.scribe.code;
      return (
        <section key={p.paperId} aria-labelledby={`p${p.paperId}`} className="grid gap-4">
          <div><h2 id={`p${p.paperId}`}>{p.title}, {showDay(p.reportAt)}</h2><p className="text-soft">{p.exam} · {p.centre}, {p.place} · নিয়ম: {p.rule ?? "প্রকাশ হয়নি, অফিসকে দেখতে হবে"}</p></div>
          {plan.length > 1 && <div className="card grid gap-3 !border-teal"><h3>সবার জন্য একসঙ্গে ভাগ</h3><p>আগে সবাইকে একজন প্রধান দেওয়ার চেষ্টা, তারপর বাকিদের থেকে বিকল্প।</p>
            <ul>{plan.map((c) => <li key={c.entryPaperId}><strong>{c.reference}</strong>: প্রধান {code(c, c.plan.primary!)}{c.plan.standby ? `, বিকল্প ${code(c, c.plan.standby)}` : ", বিকল্প নেই"}{c.nomination.primaryId && c.nomination.primaryId !== c.plan.primary && " (পরীক্ষার্থীর প্রথম পছন্দ নয়)"}</li>)}{without.map((c) => <li key={c.entryPaperId} className="text-rust"><strong>{c.reference}</strong>: উপযুক্ত কেউ নেই</li>)}</ul>
            <ActionForm action={invitePlan} small submit="এভাবে আমন্ত্রণ পাঠান" hidden={{ paperId: p.paperId }} /></div>}
          <div className="grid items-start gap-5 lg:grid-cols-2">{group.map((c) => <CaseCard key={c.entryPaperId} c={c} history={history} agreements={agreements} />)}</div>
        </section>
      );
    })}</div>
  );
}

function CaseCard({ c, history, agreements }: { c: Case; history: LogRow[]; agreements: OfficeAgreement[] }) {
  const open = (["primary", "standby"] as const).filter((r) => !roleOf(c, r));
  const fit = c.suggestions.filter((s) => !s.match.blocks.length), not = c.suggestions.filter((s) => s.match.blocks.length);
  const past = history.filter((h) => c.bookings.some((b) => b.id === h.bookingId));
  return (
    <article className="card grid gap-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3>আবেদন {c.reference}</h3><Badge tone={needsOffice(c) ? "warn" : "plain"}>{needsOffice(c) ? "আপনার কাজ আছে" : "অপেক্ষায় বা শেষ"}</Badge></div>
      <p className="text-soft">{showTime(c.reportAt)} থেকে {showTime(finishOf(c))}{c.extra > 0 && `, বাড়তি ${toBangla(c.extra)} মিনিটসহ`} · {LANGUAGES[c.language]}{c.nomination.officeHelp && " · অফিসের সাহায্য চেয়েছে"}</p>
      {c.changes.map((k) => <Notice key={k.bookingId} tone="warn" title="পরীক্ষার্থী গোপনে বদল চেয়েছে"><p>{k.reason}</p><p>শ্রুতিলেখককে কারণ বলবেন না।</p></Notice>)}
      {c.gap && <Notice tone="bad" title="প্রধান শ্রুতিলেখক নেই"><p>{c.gap.note}</p><p>পরীক্ষার্থীকে পরের খবর: {showDayTime(c.gap.nextUpdateAt)}</p></Notice>}
      {c.bookings.filter(live).map((b) => <BookingRow key={b.id} b={b} c={c} agreement={agreements.find((a) => a.bookingId === b.id)} />)}
      {open.length > 0 && (fit.length > 0 || open.includes("primary")) && (
        <details open={open.includes("primary") || fit.some((s) => s.wish === "standby")}><summary className="font-bold">উপযুক্ত {toBangla(fit.length)}জন</summary>
          <ul className="mt-3 grid gap-4">{fit.map((s) => (
            <li key={s.scribe.id} className="grid gap-2 border-t border-line pt-3"><p className="flex flex-wrap items-center gap-2"><strong>{s.scribe.code}</strong> {SCRIBE_LEVELS[s.scribe.level]}{s.wish && <Badge tone="good">পরীক্ষার্থীর পছন্দ: {PAIR_ROLES[s.wish]}</Badge>}</p>
              <p className="text-[.95rem]">{s.match.reasons.join(" · ")}</p>{s.match.review.map((r) => <p key={r} className="text-ask">নিজে দেখুন: {r}</p>)}
              <ActionForm action={invite} small tone="line" submit={<>আমন্ত্রণ পাঠান<span className="sr-only">: {s.scribe.code}</span></>} hidden={{ entryPaperId: c.entryPaperId, scribeId: s.scribe.id }}><SelectField id={`r${c.entryPaperId}${s.scribe.id}`} label={`${s.scribe.code} হবেন`} name="role" options={Object.fromEntries(open.map((r) => [r, PAIR_ROLES[r]]))} defaultValue={s.wish && open.includes(s.wish) ? s.wish : open[0]} /></ActionForm></li>
          ))}</ul>{!fit.length && <p className="mt-2">এই সময়ে উপযুক্ত কেউ নেই। নিচে পরীক্ষার্থীর জন্য খবর লিখুন।</p>}</details>)}
      {open.length > 0 && not.length > 0 && <details><summary className="link w-fit">যাঁরা মিলছেন না, {toBangla(not.length)}জন</summary><ul className="mt-2 grid gap-1">{not.map((s) => <li key={s.scribe.id}><strong>{s.scribe.code}</strong>: {s.match.blocks.join(", ")}{s.wish && " (পরীক্ষার্থীর পছন্দ)"}</li>)}</ul></details>}
      {(c.gap || (!roleOf(c, "primary") && !fit.length)) && <ActionForm action={saveGap} small submit="খবর রাখুন" hidden={{ entryPaperId: c.entryPaperId }} className="grid gap-3 rounded-xl border border-line p-4"><p className="font-bold">পরীক্ষার্থী কী জানবে</p><TextArea id={`g${c.entryPaperId}`} label="কী করা হচ্ছে" name="note" rows={2} defaultValue={c.gap?.note} /><TextField id={`u${c.entryPaperId}`} label="পরের খবর কখন" name="nextUpdateAt" type="datetime-local" defaultValue={c.gap ? toDhakaInput(c.gap.nextUpdateAt) : undefined} /></ActionForm>}
      {past.length > 0 && <details><summary className="link w-fit">সিদ্ধান্তের ইতিহাস</summary><ol className="mt-2 grid gap-1 text-[.95rem]">{past.map((h, i) => <li key={i}>{showDayTime(h.at)} · {c.bookings.find((b) => b.id === h.bookingId)!.scribe}: {EVENTS[h.event]}{h.note && `, “${h.note}”`} · {h.by}, বিজ্ঞপ্তির সংস্করণ {toBangla(h.revision)}</li>)}</ol></details>}
    </article>
  );
}

function BookingRow({ b, c, agreement: a }: { b: Booking; c: Case; agreement?: OfficeAgreement }) {
  const review = c.rule === null;
  const m = c.meetings.find((x) => x.bookingId === b.id);
  const lonely = b.role === "standby" && b.state === "approved" && !c.bookings.some((x) => x.role === "primary" && live(x));
  return (
    <div className="grid gap-3 rounded-xl bg-paper p-4"><p className="flex flex-wrap items-center justify-between gap-2"><span><strong>{PAIR_ROLES[b.role]}:</strong> {b.scribe}</span><BookingBadge state={b.state} /></p>
      {b.scribeNote && <p>শ্রুতিলেখক: “{b.scribeNote}”</p>}
      {b.state === "accepted" && <ActionForm action={decide} submit="সিদ্ধান্ত রাখুন" small hidden={{ id: b.id, version: b.version, revision: b.revision }}>
        <p>নিয়ম: <strong>{c.rule ?? "প্রকাশ হয়নি"}</strong> · বিজ্ঞপ্তির সংস্করণ {toBangla(b.revision)}</p>
        <SelectField id={`d${b.id}`} label="সিদ্ধান্ত" name="state" empty="বেছে নিন" options={{ approved: "এই পরীক্ষার জন্য অনুমোদন", returned: "আবার উত্তর চাই", refused: "অনুমোদন নয়" }} />
        <TextField id={`n${b.id}`} label="কারণ" name="note" hint={review ? "নিয়ম প্রকাশ হয়নি, তাই কী দেখে সিদ্ধান্ত নিলেন লিখুন" : "অনুমোদন না দিলে বা আবার উত্তর চাইলে লিখুন"} />
        <Choices legend="নিয়ম বা প্রমাণ জানা না থাকলে" name="checked" options={{ yes: "আমি নিজে যাচাই করেছি" }} /></ActionForm>}
      {b.state === "approved" && <p className="text-[.95rem]">{b.officeNote && `“${b.officeNote}” · `}{b.rule && `${b.rule} · `}{b.decidedAt && showDayTime(b.decidedAt)}</p>}
      {lonely && (b.handoverAt ? <Notice title="দুজনের উত্তরের অপেক্ষা"><p>শ্রুতিলেখক: {b.scribeYesAt ? "রাজি" : "উত্তর বাকি"} · পরীক্ষার্থী: {b.candidateYesAt ? "রাজি" : "উত্তর বাকি"}</p></Notice> : <ActionForm action={startHandover} small submit="বিকল্পকে প্রধান হতে বলুন" hidden={{ id: b.id }} />)}
      {b.state === "approved" && <div className="grid gap-3 border-t border-line pt-3"><p className="flex flex-wrap items-center gap-2"><strong>নির্ভুল</strong>{a ? <><AgreementBadge a={a} />{a.live && a.state === "answering" && <span className="text-soft">{toBangla(a.sent)}/২ জন উত্তর দিয়েছেন</span>}</> : <span className="text-soft">যাচাই খোলা হয়নি</span>}</p>
        {a?.live && a.state === "review" && <p>বিজ্ঞপ্তিতে যা নেই তা <strong>বিজ্ঞপ্তি ও সংশোধন</strong> থেকে প্রকাশ করুন, তারপর নতুন যাচাই খুলুন।</p>}
        {a?.live && a.closed && a.state !== "done" && <CompareTable rows={a.closed} one="পরীক্ষার্থী" two="শ্রুতিলেখক" />}
        {!a?.live && <ActionForm action={openAgreement} small tone="line" submit={<>দুজনের যাচাই খুলুন<span className="sr-only">: {b.scribe}</span></>} hidden={{ bookingId: b.id }} />}</div>}
      {b.state === "approved" && <details><summary className="btn btn-line btn-small w-fit">{m ? `অনুশীলন ${showDay(m.at)}${m.doneAt ? ", হয়েছে" : ""}` : "অনুশীলন ঠিক করুন"}</summary>
        <ActionForm className="mt-3 grid gap-3" action={meeting} small submit="অনুশীলন রাখুন" hidden={{ id: b.id }}><SelectField id={`x${b.id}`} label="কী অনুশীলন" name="exercise" options={EXERCISES} defaultValue={m?.exercise} /><TextField id={`t${b.id}`} label="কখন" name="at" type="datetime-local" defaultValue={m && toDhakaInput(m.at)} /><TextField id={`l${b.id}`} label="কোথায়" name="place" defaultValue={m?.place ?? "স্কুল খ, সম্পদকক্ষ"} /><TextField id={`v${b.id}`} label="তত্ত্বাবধানে" name="supervisor" defaultValue={m?.supervisor ?? "স্কুলের সহায়তা শিক্ষক"} /></ActionForm></details>}
      <details><summary className="link w-fit">জুটি শেষ করুন</summary><ActionForm className="mt-3 grid gap-3" action={end} small tone="risk" submit="শেষ করুন" hidden={{ id: b.id }} confirm={`${b.scribe} আর ${c.title} লিখবেন না`} /></details>
    </div>
  );
}
