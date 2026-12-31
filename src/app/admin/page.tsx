import type { Metadata } from "next";
import { ActionForm } from "@/components/form";
import { GapMatrix } from "@/components/gap-matrix";
import { Badge, PageHead, Stat } from "@/components/ui";
import { ROLES } from "@/domain/demo";
import { showDayTime, toBangla } from "@/domain/format";
import { publishable } from "@/domain/gaps";
import { startRate } from "@/domain/impact";
import { resetAll } from "@/server/actions/admin";
import { account } from "@/server/actions/support";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { closeLapsed } from "@/server/requests";
import { adminLog, listAccounts, serviceGaps } from "@/server/support";

export const metadata: Metadata = { title: "পরিচালনা" };

export default async function Admin() {
  const actor = await pageActor("/admin", "admin");
  const db = await getDb();
  const now = new Date();
  await closeLapsed(db, now);
  const cases = await db.query<{ openedAt: Date; startedAt: Date | null }>(`select opened_at as "openedAt", started_at as "startedAt" from cases`);
  const [r] = await db.query<{ n: number }>("select count(*)::int as n from referrals");
  const [gaps, people, log] = await Promise.all([serviceGaps(db, actor), listAccounts(db, actor), adminLog(db, actor)]);
  // Small groups are dropped here, before anything is sent to the page.
  const shown = publishable(gaps);
  const rate = startRate(cases, now);
  return (
    <div className="wrap py-9">
      <PageHead who="teacher" title="পরিচালনা">শুধু যোগফল। কোনো শিশুর তথ্য এই পেজে আসে না। আগের ১৮টি কাল্পনিক অনুরোধও গোনা আছে।</PageHead>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="অনুরোধ" value={toBangla(cases.length)} note="একটি প্রয়োজনে একবারই গোনা" />
        <Stat label="প্রতিষ্ঠানে পাঠানো" value={toBangla(r!.n)} note="আগের নমুনা বাদে, বিকল্পসহ" />
        <Stat label="সেবা শুরু" value={toBangla(cases.filter((c) => c.startedAt).length)} note="পরিবার নিশ্চিত করেছে" />
        <Stat label="৩০ দিনে শুরু" value={rate.percent === null ? "–" : `${toBangla(rate.percent)}%`} note={rate.percent === null ? "এখনও পর্যাপ্ত তথ্য নেই" : `${toBangla(rate.mature)}টি পুরোনো অনুরোধের হিসাব`} />
      </div>
      <section className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-4" aria-labelledby="gaps">
        <div><h2 id="gaps">কোথায় সহায়তার ঘাটতি বেশি</h2><p className="max-w-3xl text-soft">প্রতিটি ঘরে সেই এলাকার কত অনুরোধে পরিবার এখনো জানায়নি যে সেবা শুরু হয়েছে। একটি পরিবার কয়েকটি প্রতিষ্ঠানে চেষ্টা করলেও একবারই গোনা। এটি প্রতিষ্ঠানের আসনের হিসাব নয়। সব তথ্য কাল্পনিক।</p></div>
        <GapMatrix shown={shown} />
      </section>
      <section className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-4" aria-labelledby="people">
        <div><h2 id="people">কে কী করতে পারে</h2><p className="text-soft">ভূমিকা এখান থেকে বদলানো যায় না, নিজেরটিও নয়। অ্যাকাউন্ট বন্ধ করলে সে সঙ্গে সঙ্গে বের হয়ে যায়।</p></div>
        <div className="card relative overflow-x-auto" role="region" aria-label="অ্যাকাউন্টের টেবিল" tabIndex={0}><table className="table min-w-[36rem]"><thead><tr><th scope="col">অ্যাকাউন্ট</th><th scope="col">ভূমিকা</th><th scope="col">অবস্থা</th><th scope="col"><span className="sr-only">কাজ</span></th></tr></thead>
          <tbody>{people.map((p) => <tr key={p.id}><td><strong>{p.alias}</strong><br /><code>{p.username}</code></td><td>{ROLES[p.role]}</td><td><Badge tone={p.active ? "good" : "bad"}>{p.active ? "চালু" : "বন্ধ"}</Badge></td>
            <td>{p.role !== "admin" && <ActionForm action={account} tone="line" small submit={<>{p.active ? "বন্ধ করুন" : "চালু করুন"}<span className="sr-only">: {p.alias}</span></>} hidden={{ profileId: p.id, active: p.active ? "no" : "yes" }} />}</td></tr>)}</tbody></table></div>
        {log.length > 0 && <div><h3>সাম্প্রতিক পরিবর্তন</h3><ul className="mt-2 grid gap-1">{log.map((l) => <li key={l.id}>{l.action} <span className="text-soft">· {showDayTime(l.at)}</span></li>)}</ul></div>}
      </section>
      <section className="card mt-10 grid gap-3"><h2>ডেমো আবার শুরু করুন</h2>
        <p>সব কাল্পনিক অনুরোধ মুছে যাবে, আর সেবা ও তারিখ আগের অবস্থায় ফিরবে। অ্যাকাউন্টগুলো থাকবে। এটি ফেরানো যায় না।</p>
        <ActionForm action={resetAll} tone="risk" submit="ডেমো আবার শুরু করুন" confirm="সব অনুরোধ মুছতে চাই" />
      </section>
    </div>
  );
}
