import type { Metadata } from "next";
import { ScribeFinder } from "@/components/scribe-finder";
import { PageHead } from "@/components/ui";
import { addDays, dhakaDay } from "@/domain/format";
import { STUDENT_LEVELS, SCRIBE_LEVELS, keysOf } from "@/domain/options";
import { highestScribeLevel } from "@/domain/scribe";
import { getDb } from "@/server/db";
import { isId } from "@/server/form";
import { listCentrePoints, scribeSchools } from "@/server/places";

export const metadata: Metadata = { title: "শ্রুতিলেখক খুঁজুন" };
export const dynamic = "force-dynamic";

export default async function Scribes({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  const db = await getDb(), now = new Date();
  const [{ branch }, centres] = await Promise.all([searchParams, listCentrePoints(db)]);
  const school = isId(branch) ? (await scribeSchools(db, now)).find((s) => s.branchId === branch) : undefined;
  return (
    <div className="wrap py-9">
      <PageHead who="scribe" title="শ্রুতিলেখক খুঁজুন">পরীক্ষার দিন কে ফাঁকা আর কে নিয়মে মেলেন, এখানেই দেখুন। খুঁজতে অ্যাকাউন্ট লাগে না।</PageHead>
      <ScribeFinder tomorrow={addDays(dhakaDay(now), 1)} centres={centres} only={school && { id: school.branchId, name: school.orgName }} />
      <section className="mt-12 grid items-start gap-6 md:grid-cols-2" aria-labelledby="rule">
        <div className="grid gap-2"><h2 id="rule">শ্রুতিলেখকের শ্রেণির নিয়ম</h2>
          <p>২০২৫ সালের শ্রুতিলেখক নীতিমালার তফসিল ১ অনুযায়ী শ্রুতিলেখক একটি নির্দিষ্ট শ্রেণির বেশি হতে পারেন না। এই অ্যাপ সেই সীমা পার হওয়া কাউকে অনুরোধ করতে দেয় না।</p>
          <p className="text-soft">এখানে পাঠানো অনুরোধ মানে বোর্ডের অনুমোদন নয়। চূড়ান্ত অনুমোদন দেয় পরীক্ষার কর্তৃপক্ষ।</p>
        </div>
        <div className="card overflow-x-auto" role="region" aria-label="শ্রেণির সীমার টেবিল" tabIndex={0}><table className="table"><thead><tr><th scope="col">শিক্ষার্থী</th><th scope="col">শ্রুতিলেখক সর্বোচ্চ</th></tr></thead>
          <tbody>{keysOf(STUDENT_LEVELS).map((l) => <tr key={l}><td>{STUDENT_LEVELS[l]}</td><td className="font-semibold">{SCRIBE_LEVELS[highestScribeLevel(l)]}</td></tr>)}</tbody></table></div>
      </section>
    </div>
  );
}
