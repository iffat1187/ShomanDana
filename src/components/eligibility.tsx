"use client";
import { useState, useTransition } from "react";
import { STUDENT_LEVELS } from "@/domain/options";
import { askOffice, checkEligibility, type EligibilityResult } from "@/server/actions/exams";
import { SelectField, TextArea, TextField } from "./fields";
import { ActionForm } from "./form";
import { Badge, Notice } from "./ui";

const HEAD = { yes: "লেখা শর্তগুলো মিলেছে", no: "একটি শর্ত মিলছে না", review: "অফিসকে জিজ্ঞাসা করতে হবে" };

export function Eligibility({ examId, candidate }: { examId: string; candidate: boolean }) {
  const [r, setR] = useState<EligibilityResult | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const missing = r?.findings?.filter((f) => f.state === "unknown").map((f) => f.label) ?? [];
  return (
    <div className="grid gap-4">
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); start(async () => { try { setR(await checkEligibility(examId, d)); setFailed(false); } catch { setFailed(true); } }); }}>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="বয়স" name="age" inputMode="numeric" aria-invalid={r?.fields?.age ? true : undefined} />
          <SelectField label="শ্রেণি" name="level" empty="বেছে নিন" options={STUDENT_LEVELS} aria-invalid={r?.fields?.level ? true : undefined} />
          <TextField label="উপস্থিতি, শতাংশে" name="attendance" inputMode="numeric" aria-invalid={r?.fields?.attendance ? true : undefined} />
        </div>
        <button className="btn btn-main justify-self-start" disabled={pending}>শর্ত মিলিয়ে দেখুন</button>
        <div role="alert" className="empty:hidden">{(r?.fields || failed) && <div className="rounded-xl bg-blush p-3 font-semibold text-rust">{failed ? "সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।" : Object.values(r!.fields!).map((f) => <p key={f}>{f}</p>)}</div>}</div>
      </form>
      {r?.result && (
        <div role="status" className="grid gap-3">
          <Notice tone={r.result === "yes" ? "good" : r.result === "no" ? "bad" : "warn"} title={HEAD[r.result]}>
            <ul className="mt-2 grid gap-1.5">{r.findings!.map((f) => <li key={f.label} className="flex flex-wrap items-center gap-2"><strong>{f.label}:</strong> {f.text} <Badge tone={f.state === "yes" ? "good" : f.state === "no" ? "bad" : "plain"}>{f.state === "yes" ? "মিলেছে" : f.state === "no" ? "মেলেনি" : "জানা নেই"}</Badge></li>)}</ul>
            <p className="mt-2">{r.result === "yes" ? "চূড়ান্ত সিদ্ধান্ত পরীক্ষা অফিসের।" : r.result === "no" ? "ভুল মনে হলে বা বিশেষ ছাড় থাকলে অফিসে কথা বলুন।" : "বিজ্ঞপ্তিতে শর্তটি লেখা নেই। তাই ধরে নেওয়া হচ্ছে না যে আপনি যোগ্য।"}</p>
          </Notice>
          {r.result !== "yes" && (candidate
            ? <ActionForm action={askOffice} submit="অফিসে প্রশ্ন পাঠান" hidden={{ examId, missing: missing.join("|") }} resetOnOk><TextArea label="কী জানতে চান" name="detail" rows={2} hint="পরিচয়পত্রের নম্বর বা ফোন লিখবেন না" /></ActionForm>
            : <p className="text-soft">পরীক্ষার্থীর অ্যাকাউন্টে ঢুকলে এখান থেকেই অফিসে প্রশ্ন পাঠানো যায়।</p>)}
        </div>
      )}
    </div>
  );
}
