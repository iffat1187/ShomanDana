"use client";
import { EyeOff, Send, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { parseWhole, showDay, taka, toBangla } from "@/domain/format";
import { AREAS, LANGUAGES, NEEDS, PERIODS, SHARED_FIELDS, STUDENT_LEVELS, ageBand, type Need } from "@/domain/options";
import { sharedFields } from "@/domain/shared";
import { send } from "@/server/actions/family";
import { AID_TERMS, readAid, saveAid } from "./aid";
import { draftProblem, readDraft, saveDraft, type Draft, type RequestService } from "./draft";
import { Choices, SelectField, TextField } from "./fields";
import { ActionForm } from "./form";
import { Notice } from "./ui";

type Props = {
  service: RequestService & { org: string; branch: string; minAge: number; maxAge: number };
  unavailable?: string;
  scribe?: { id: string; code: string }; tomorrow: string; until: string; existing: (Draft & { caseId: string }) | null;
  aidFor?: { id: string; title: string };
};

export function ApplyForm({ service, unavailable, scribe, tomorrow, until, existing, aidFor }: Props) {
  const exam = service.kind === "scribe";
  const [d, setD] = useState<Draft>(existing ?? { age: "", area: "savar", needs: [], budget: "", period: "month", examOn: "", language: exam ? "bn" : "", level: "" });
  const [agreed, setAgreed] = useState(false);
  useEffect(() => {
    if (existing) return;
    const aid = aidFor && readAid(aidFor.id);
    const saved = Object.fromEntries(Object.entries(aidFor ? { age: aid?.age, area: aid?.area, needs: aid?.needs } : readDraft()).filter(([, v]) => v));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setD((old) => ({ ...old, ...saved }));
  }, [existing, aidFor]);
  // Any change to what will be shared needs a fresh look and a fresh tick.
  const set = (change: Draft) => { setD((old) => ({ ...old, ...change })); setAgreed(false); if (existing) return; if (aidFor) saveAid(aidFor.id, change); else saveDraft(change); };
  const problem = unavailable ?? draftProblem(service, d);
  const age = parseWhole(d.age ?? "");
  const fields = sharedFields(service.kind, Boolean(scribe));
  const value: Record<string, string> = {
    age_band: age === null || age > 17 ? "বয়স লিখলে দেখা যাবে" : ageBand(age),
    needs: d.needs?.length ? d.needs.map((n) => NEEDS[n]).join(", ") : "কোনোটি বাছা হয়নি",
    exam_on: d.examOn ? showDay(d.examOn) : "তারিখ দিন", writing_language: d.language ? LANGUAGES[d.language] : "ভাষা বাছুন",
    student_level: d.level ? STUDENT_LEVELS[d.level] : "শ্রেণি বাছুন", scribe: scribe?.code ?? "",
  };
  const kept = ["নাম ও ফোন", "সঠিক বয়স", "এলাকা", "রোগের নাম বা সনদ", ...(d.budget ? [`বাজেট${parseWhole(d.budget) === null ? "" : `, ${taka(parseWhole(d.budget)!)}`}`] : ["বাজেট"]), ...(existing ? ["আগের প্রতিষ্ঠানের উত্তর"] : [])];

  return (
    <ActionForm action={send} disabled={!agreed || Boolean(problem)} submit={<><Send aria-hidden className="size-5" />সম্মতি দিয়ে পাঠান</>}
      className="grid items-start gap-6 lg:grid-cols-2 lg:[&>div:last-child]:col-start-2"
      hidden={{ serviceId: service.id, ...(existing && { caseId: existing.caseId }), ...(scribe && { scribeId: scribe.id }), ...(exam && { exam: "yes" }), ...(aidFor && { aid: "yes" }) }}>
      <section className="card grid gap-4" aria-labelledby="mine">
        <h2 id="mine">আপনার প্রয়োজন</h2>
        {existing ? <p className="text-soft">একই অনুরোধ চলছে, তাই প্রয়োজনের তথ্য আগেরটাই থাকছে। নতুন প্রতিষ্ঠানের জন্য নতুন করে সম্মতি লাগবে।</p> : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="শিশুর বয়স" name="age" inputMode="numeric" value={d.age ?? ""} onChange={(e) => set({ age: e.target.value })} hint={`এই সেবা ${toBangla(service.minAge)} থেকে ${toBangla(service.maxAge)} বছরের জন্য`} />
              <SelectField label="এলাকা" name="area" options={AREAS} value={d.area || "savar"} onChange={(e) => set({ area: e.target.value as Draft["area"] })} />
            </div>
            <Choices legend="কোন সুবিধা থাকতেই হবে?" name="needs" options={NEEDS} chosen={d.needs} onChange={(v, on) => set({ needs: on ? [...(d.needs ?? []), v as Need] : d.needs?.filter((n) => n !== v) })} />
            {exam ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="পরীক্ষার তারিখ" name="examOn" type="date" min={tomorrow} value={d.examOn ?? ""} onChange={(e) => set({ examOn: e.target.value })} />
                <SelectField label="শিক্ষার্থীর শ্রেণি" name="level" empty="বেছে নিন" options={STUDENT_LEVELS} value={d.level ?? ""} onChange={(e) => set({ level: e.target.value as Draft["level"] })} />
                <SelectField label="লেখার ভাষা" name="language" empty="বেছে নিন" options={LANGUAGES} value={d.language ?? ""} onChange={(e) => set({ language: e.target.value as Draft["language"] })} />
              </div>
            ) : aidFor ? (
              <Notice><p>“{aidFor.title}” বাছার পর এই খোঁজ শুরু হয়েছে। স্কুলের বাজেট এখানে যোগ হয়নি আর প্রতিষ্ঠানের কাছেও যাবে না।</p><p className="font-semibold">{AID_TERMS}</p></Notice>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="সর্বোচ্চ খরচ, টাকায়" name="budget" inputMode="numeric" value={d.budget ?? ""} onChange={(e) => set({ budget: e.target.value })} hint="ইচ্ছা হলে লিখুন" />
                <SelectField label="খরচের হিসাব" name="period" options={PERIODS} value={d.period} onChange={(e) => set({ period: e.target.value as Draft["period"] })} />
              </div>
            )}
          </>
        )}
        {problem && <p role="alert" className="font-semibold text-rust">{problem}</p>}
        {exam && !scribe && <p className="text-soft">নির্দিষ্ট শ্রুতিলেখক বাছা হয়নি। স্কুল একজন খুঁজে দেখবে।</p>}
      </section>
      <section className="card grid gap-4 !border-2 !border-teal" aria-labelledby="goes">
        <h2 id="goes" className="flex items-start gap-2"><ShieldCheck aria-hidden className="mt-1 size-6 shrink-0 text-teal" />শুধু {service.org}, {service.branch} দেখবে</h2>
        <dl className="grid gap-2">
          {fields.map((f) => <div key={f} className="flex flex-wrap justify-between gap-x-4 border-b border-line pb-2"><dt className="text-soft">{SHARED_FIELDS[f]}</dt><dd className="font-semibold">{value[f]}</dd></div>)}
        </dl>
        <div className="rounded-xl bg-plain p-3.5"><p className="flex items-center gap-2 font-semibold"><EyeOff aria-hidden className="size-5" />এগুলো যাবে না</p><p>{kept.join(", ")}</p></div>
        <p className="text-soft">উদ্দেশ্য: এই সেবা পাওয়া যাবে কি না জানা। সম্মতি {showDay(until)} পর্যন্ত থাকবে। এর আগে যেকোনো সময় তুলে নিতে পারবেন।</p>
        {fields.map((f) => <input key={f} type="hidden" name="fields" value={f} />)}
        <label className="chip !items-start py-2.5"><input type="checkbox" name="consent" value="yes" className="mt-1.5" disabled={Boolean(problem)} checked={agreed && !problem} onChange={(e) => setAgreed(e.target.checked)} />ওপরের তথ্যগুলো শুধু এই প্রতিষ্ঠানে পাঠাতে সম্মতি দিচ্ছি</label>
      </section>
    </ActionForm>
  );
}
