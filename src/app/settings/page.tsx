import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Beside, Badge, PageHead, type Tone } from "@/components/ui";
import { RoutineDraft } from "@/components/routine-draft";
import { SettingsForm } from "@/components/settings-form";

import { currentActor } from "@/server/auth";

export const metadata: Metadata = { title: "দেখার সুবিধা" };

const WAYS: [string, Tone, string, string][] = [
  ["বাংলা লেখা শোনা", "good", "চলছে", "যন্ত্রে বাংলা কণ্ঠ থাকলে কাজ করে।"],
  ["রুটিনের লেখা থেকে খসড়া", "good", "চলছে", "পরীক্ষার্থীর অ্যাকাউন্টে। মিলিয়ে না রাখলে সময়সূচিতে যায় না। ছবি পড়তে পারে না।"],
  ["পৌঁছানোর খবর", "warn", "অনুকরণ", "সম্মতি নিয়ে নমুনা বার্তা দেখায়, কোথাও পাঠায় না।"],
  ["কথা বলে লেখা", "plain", "পরিকল্পনায়", "আগে আলাদা সম্মতি আর ব্যবহারকারীদের দিয়ে পরীক্ষা দরকার।"],
  ["ইন্টারনেট ছাড়া পড়া", "plain", "পরিকল্পনায়", "এখন সময়সূচি আর নির্ভুলের কাগজ ছাপিয়ে রাখা যায়।"],
  ["বাংলা ইশারা ভাষা", "plain", "পরিকল্পনায়", "ইশারাভাষী মানুষদের সঙ্গে বানাতে হবে, নিজে বানানো ঠিক হবে না।"],
  ["বোর্ডের আসল বিজ্ঞপ্তি", "plain", "পরিকল্পনায়", "কর্তৃপক্ষের অনুমতি ছাড়া যুক্ত হবে না।"],
];

export default async function Settings() {
  const jar = await cookies();
  const actor = await currentActor();
  return (
    <div className="wrap py-9">
      <PageHead who="materials" title="দেখার সুবিধা">বদলালে সঙ্গে সঙ্গে দেখা যাবে, আর এই ব্রাউজারে মনে থাকবে।</PageHead>
      <Beside who="school">
      <SettingsForm start={{ text: jar.get("sd_text")?.value ?? "md", contrast: jar.get("sd_contrast")?.value ?? "normal", theme: jar.get("sd_theme")?.value ?? "light", lang: jar.get("sd_lang")?.value ?? "bn" }} />
      {actor?.role === "candidate" && <section aria-labelledby="routine-h" className="mt-10"><h2 id="routine-h" className="mb-1">রুটিনের লেখা থেকে সময়সূচি</h2><p className="mb-4 text-soft">লেখা পড়া হয় আপনার ব্রাউজারেই, কোনো এআই বা বাইরের সেবায় যায় না।</p><div className="card"><RoutineDraft /></div></section>}
      <section aria-labelledby="later" className="mt-10"><h2 id="later" className="mb-1">আরও সহজ করার উপায়</h2><p className="mb-4 text-soft">কোনটি এখন কাজ করে আর কোনটি শুধু পরিকল্পনা, পরিষ্কার করে লেখা।</p>
        <ul className="grid gap-3">{WAYS.map(([name, tone, state, text]) => <li key={name} className="card !py-4"><p className="flex flex-wrap items-center justify-between gap-2"><strong>{name}</strong><Badge tone={tone}>{state}</Badge></p><p className="mt-1 text-soft">{text}</p></li>)}</ul></section>
      </Beside>
    </div>
  );
}
