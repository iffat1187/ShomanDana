import type { Metadata } from "next";
import { InstitutionExplorer } from "@/components/institutions";
import { PageHead } from "@/components/ui";
import { getDb } from "@/server/db";
import { listBranches, listCentrePoints } from "@/server/places";

export const metadata: Metadata = { title: "প্রতিষ্ঠান খুঁজুন" };
export const dynamic = "force-dynamic";

export default async function Institutions() {
  const db = await getDb(), now = new Date();
  const [branches, centres] = await Promise.all([listBranches(db, now), listCentrePoints(db)]);
  return (
    <div className="wrap py-9">
      <PageHead who="therapy" title="প্রতিষ্ঠান খুঁজুন">কাছে কোন প্রতিষ্ঠান কী সেবা দেয়, তালিকা আর মানচিত্রে দেখুন। অ্যাকাউন্ট বা অবস্থান ছাড়াও খোঁজা যায়।</PageHead>
      <InstitutionExplorer branches={branches} centres={centres} at={now} />
    </div>
  );
}
