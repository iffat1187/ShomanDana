import type { Metadata } from "next";
import { Choices, SelectField, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Facts, PageHead } from "@/components/ui";
import { showDay, toBangla } from "@/domain/format";
import { LANGUAGES, SCRIBE_LEVELS, STUDENT_LEVELS, keysOf } from "@/domain/options";
import { EVIDENCE, SKILLS } from "@/domain/pairing";
import { levelAllowed } from "@/domain/scribe";
import { saveProfile } from "@/server/actions/scribes";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { getProfile } from "@/server/scribes";

export const metadata: Metadata = { title: "শ্রুতিলেখকের প্রোফাইল" };

export default async function ScribeProfile() {
  const actor = await pageActor("/scribe/profile", "scribe");
  const p = await getProfile(await getDb(), actor, new Date());
  const allowed = keysOf(STUDENT_LEVELS).filter((l) => levelAllowed(p.level, l)).map((l) => STUDENT_LEVELS[l]);
  return (
    <div className="wrap max-w-5xl py-9">
      <PageHead title="প্রোফাইল" aside={<Badge tone={p.evidence === "verified" ? "good" : p.evidence === "refused" ? "bad" : "warn"}>{EVIDENCE[p.evidence]}</Badge>}>পরীক্ষার্থী ও অফিস আপনাকে {p.code} হিসেবে দেখেন। নাম বা ফোন দেখানো হয় না।</PageHead>
      <div className="grid items-start gap-7 lg:grid-cols-[1.4fr_1fr]">
        <ActionForm className="card grid gap-5" action={saveProfile} submit="প্রোফাইল রাখুন">
          <SelectField label="কোন শ্রেণিতে পড়েন" name="level" options={SCRIBE_LEVELS} defaultValue={p.level} />
          <Choices legend="কোন ভাষায় লিখতে পারেন" name="languages" options={LANGUAGES} chosen={p.languages} />
          <TextField label="কোন কোন বিষয়" name="subjects" defaultValue={p.subjects} hint="কমা দিয়ে লিখুন" />
          <Choices legend="আর যা পারেন" name="skills" options={SKILLS} chosen={p.skills} />
          <TextField label="আরেক কেন্দ্রে যেতে কত মিনিট ধরবেন" name="travel" inputMode="numeric" defaultValue={toBangla(p.travel)} />
          <TextField label="শ্রেণির প্রমাণ" name="evidence" defaultValue={p.evidenceNote} hint="কী কাগজ আছে শুধু সেটুকু লিখুন, নম্বর নয়। এটি শুধু যাচাইকারী দেখেন। বদলালে আবার যাচাই হবে।" />
          <Choices legend="এখন দায়িত্ব নিতে চান?" name="active" type="radio" options={{ yes: "হ্যাঁ", no: "এখন নয়" }} chosen={[p.active ? "yes" : "no"]} />
        </ActionForm>
        <aside className="grid gap-4"><h2>অন্যরা যা দেখেন</h2>
          <Facts rows={[["পরিচয়", p.code], ["শ্রেণি", SCRIBE_LEVELS[p.level]], ["ভাষা", p.languages.map((l) => LANGUAGES[l]).join(", ")], ["দক্ষতা", p.skills.map((s) => SKILLS[s]).join(", ") || "লেখা নেই"], ["যাচাই", `${EVIDENCE[p.evidence]}${p.evidenceUntil && p.evidence === "verified" ? `, ${showDay(p.evidenceUntil)} পর্যন্ত` : ""}`]]} />
          <p>নীতিমালা ২০২৫, তফসিল ১ অনুযায়ী যাঁদের জন্য লিখতে পারবেন: <strong>{allowed.join(", ") || "কেউ নয়"}</strong>। অন্য কর্তৃপক্ষের নিয়ম আলাদা হতে পারে।</p>
        </aside>
      </div>
    </div>
  );
}
