"use client";
import { useEffect, useState } from "react";
import { toBangla } from "@/domain/format";
import { AGE_BANDS, AREAS, KINDS, NEEDS, PERIODS, keysOf } from "@/domain/options";
import type { Prefs } from "@/domain/suggest";
import { forgetPrefs, keepPrefs } from "@/server/actions/saved";
import { Choices, SelectField, TextField } from "./fields";
import { ActionForm } from "./form";
import { readTab, writeTab } from "./tab";

const labels = <K extends string>(o: Record<K, { label: string }>) => Object.fromEntries(keysOf(o).map((k) => [k, o[k as K].label]));

/** Optional setup. It can be put off, changed or erased at any time. */
export function PrefsCard({ prefs }: { prefs: Prefs | null }) {
  const [open, setOpen] = useState(false);
  const [later, setLater] = useState(true);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setLater(readTab<boolean>("later") === true), []);
  return (
    <section className="card grid gap-4" aria-labelledby="prefs">
      <h2 id="prefs">খোঁজার পছন্দ</h2>
      {prefs ? <p>{AGE_BANDS[prefs.band].label}, {AREAS[prefs.area]}, {KINDS[prefs.goal].label}{prefs.needs.length > 0 && `, ${prefs.needs.map((n) => NEEDS[n]).join(", ")}`}{prefs.budget !== null && `, ${PERIODS[prefs.period]} ${toBangla(prefs.budget)} টাকা পর্যন্ত`}</p>
        : <p>{later && !open ? "পছন্দ রাখা হয়নি। চাইলে যেকোনো সময় রাখতে পারেন।" : "কয়েকটি পছন্দ রাখলে প্রতিবার লিখতে হবে না, আর এই পেজে মিলিয়ে তিনটি পর্যন্ত সেবা দেখাব। এটি না করলেও সব কাজ চলবে।"}</p>}
      {!open && <div className="flex flex-wrap items-start gap-2">
        <button type="button" className="btn btn-line" onClick={() => setOpen(true)}>{prefs ? "পছন্দ বদলান" : "পছন্দ রাখুন"}</button>
        {!prefs && !later && <button type="button" className="btn btn-line" onClick={() => { writeTab("later", true); setLater(true); }}>এখন নয়</button>}
        {prefs && <ActionForm action={forgetPrefs} tone="risk" submit="পছন্দ মুছুন" />}
      </div>}
      {open && (
        <ActionForm action={async (state, data) => { const reply = await keepPrefs(state, data); if (reply?.ok) setOpen(false); return reply; }} submit="পছন্দ রাখুন">
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField label="শিশুর বয়সের পরিসর" name="band" empty="বেছে নিন" options={labels(AGE_BANDS)} defaultValue={prefs?.band ?? ""} />
            <SelectField label="এলাকা" name="area" empty="বেছে নিন" options={AREAS} defaultValue={prefs?.area ?? ""} />
            <SelectField label="কী সাহায্য দরকার" name="goal" empty="বেছে নিন" options={labels(KINDS)} defaultValue={prefs?.goal ?? ""} />
          </div>
          <Choices legend="দরকারি সুবিধা" name="needs" options={NEEDS} chosen={prefs?.needs} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="সর্বোচ্চ খরচ, টাকায়" name="budget" inputMode="numeric" hint="ইচ্ছা হলে লিখুন" defaultValue={prefs?.budget == null ? "" : toBangla(prefs.budget)} />
            <SelectField label="খরচের হিসাব" name="period" options={PERIODS} defaultValue={prefs?.period ?? "month"} />
          </div>
          <p className="text-soft">শুধু এই উত্তরগুলো আপনার অ্যাকাউন্টে থাকবে। নাম, সঠিক বয়স, রোগের নাম, ঠিকানা, ফোন, ছবি বা কাগজ লাগে না। কোনো প্রতিষ্ঠান এগুলো দেখে না।</p>
          <label className="chip !items-start py-2.5"><input type="checkbox" name="agree" value="yes" className="mt-1.5" />এগুলো আমার অ্যাকাউন্টে রাখতে রাজি</label>
          <button type="button" className="btn btn-line justify-self-start" onClick={() => setOpen(false)}>বাতিল</button>
        </ActionForm>
      )}
    </section>
  );
}
