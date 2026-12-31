import type { Metadata } from "next";
import { ActionForm } from "@/components/form";
import { PageHead, Stat } from "@/components/ui";
import { toBangla } from "@/domain/format";
import { startRate } from "@/domain/impact";
import { resetAll } from "@/server/actions/admin";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { closeLapsed } from "@/server/requests";

export const metadata: Metadata = { title: "পরিচালনা" };

export default async function Admin() {
  await pageActor("/admin", "admin");
  const db = await getDb();
  const now = new Date();
  await closeLapsed(db, now);
  const cases = await db.query<{ openedAt: Date; startedAt: Date | null }>(`select opened_at as "openedAt", started_at as "startedAt" from cases`);
  const [r] = await db.query<{ n: number }>("select count(*)::int as n from referrals");
  const rate = startRate(cases, now);
  return (
    <div className="wrap py-9">
      <PageHead title="পরিচালনা">শুধু যোগফল। কোনো শিশুর তথ্য এই পেজে আসে না।</PageHead>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="অনুরোধ" value={toBangla(cases.length)} note="একটি প্রয়োজনে একবারই গোনা" />
        <Stat label="প্রতিষ্ঠানে পাঠানো" value={toBangla(r!.n)} note="বিকল্পসহ মোট চেষ্টা" />
        <Stat label="সেবা শুরু" value={toBangla(cases.filter((c) => c.startedAt).length)} note="পরিবার নিশ্চিত করেছে" />
        <Stat label="৩০ দিনে শুরু" value={rate.percent === null ? "–" : `${toBangla(rate.percent)}%`} note={rate.percent === null ? "এখনও পর্যাপ্ত তথ্য নেই" : `${toBangla(rate.mature)}টি পুরোনো অনুরোধের হিসাব`} />
      </div>
      <section className="card mt-8 grid max-w-2xl gap-3"><h2>ডেমো আবার শুরু করুন</h2>
        <p>সব কাল্পনিক অনুরোধ মুছে যাবে, আর সেবা ও তারিখ আগের অবস্থায় ফিরবে। অ্যাকাউন্টগুলো থাকবে। এটি ফেরানো যায় না।</p>
        <ActionForm action={resetAll} tone="risk" submit="ডেমো আবার শুরু করুন" confirm="সব অনুরোধ মুছতে চাই" />
      </section>
    </div>
  );
}
