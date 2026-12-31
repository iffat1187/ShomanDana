import type { Metadata } from "next";
import Link from "next/link";
import { CheckSquare, Square } from "lucide-react";
import { SelectField, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge, Empty, Notice, PageHead } from "@/components/ui";
import { dhakaDay, showDay, showDayTime, taka, toBangla } from "@/domain/format";
import { CASE_STATES, KINDS, PERIODS, TASK_OWNERS, keysOf } from "@/domain/options";
import { PARENT_GROUPS, VISIT_QUESTIONS, totalFor, type CostLine } from "@/domain/plan";
import { dropItem, newCost, newGoal, newTask, toggleTask } from "@/server/actions/support";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { listCases } from "@/server/requests";
import { listGoals } from "@/server/support";
import { STATE_TONE } from "../cases/page";

export const metadata: Metadata = { title: "সহায়তা পরিকল্পনা" };

function Totals({ lines }: { lines: CostLine[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {keysOf(PERIODS).map((p) => {
        const t = totalFor(lines, p);
        return (
          <div key={p} className="rounded-xl bg-mint p-4">
            <p className="font-semibold">{p === "month" ? "প্রতি মাসে লাগবে" : "একবারে লাগবে"}</p>
            <p className="font-head text-3xl font-bold text-teal">{taka(t.needed)}{t.unknown.length > 0 && <span className="text-xl"> + অজানা</span>}</p>
            <p className="text-[.95rem]">জানা খরচ {taka(t.cost)}, নিশ্চিত সহায়তা {taka(t.support)}</p>
            {t.pending > 0 && <p className="mt-1 text-[.95rem] text-ask">আরও {taka(t.pending)} সহায়তা এখনো নিশ্চিত নয়, তাই বাদ দেওয়া হয়নি।</p>}
            {t.unknown.length > 0 && <p className="mt-1 text-[.95rem] text-ask">দাম জানা নেই: {t.unknown.join(", ")}</p>}
          </div>
        );
      })}
    </div>
  );
}

export default async function Plan() {
  const actor = await pageActor("/plan", "family");
  const db = await getDb();
  const now = new Date();
  const today = dhakaDay(now);
  const goals = await listGoals(db, actor, now);
  const linked = new Set(goals.map((g) => g.caseId));
  const free = Object.fromEntries((await listCases(db, actor, now)).filter((c) => !linked.has(c.id)).map((c) => [c.id, `${KINDS[c.kind].label}, ${CASE_STATES[c.state]}`]));
  const kinds = [...new Set(goals.map((g) => g.kind))];
  const groups = PARENT_GROUPS.filter((g) => !kinds.length || g.kinds.some((k) => kinds.includes(k)));
  return (
    <div className="wrap py-9">
      <PageHead who="family" title="সহায়তা পরিকল্পনা">স্কুল, থেরাপি বা পরীক্ষা, প্রতিটি লক্ষ্যের নিজের কাজ, তারিখ আর খরচ। একটি থেমে গেলেও অন্যটি চলতে থাকে। এই পেজ শুধু আপনি দেখেন।</PageHead>
      {goals.length > 0 && <section aria-labelledby="total" className="mb-8 grid gap-3"><h2 id="total">সব মিলিয়ে খরচ</h2><Totals lines={goals.flatMap((g) => g.costs)} /></section>}
      {!goals.length && <Empty title="এখনো কোনো লক্ষ্য নেই"><p>নিচে প্রথম লক্ষ্যটি লিখুন, যেমন “স্কুলে নিয়মিত যাওয়া”। শুরুর কয়েকটি কাজ নিজে থেকেই যোগ হবে।</p></Empty>}
      <div className="mt-6 grid gap-6">
        {goals.map((g) => (
          <section key={g.id} className="card grid gap-5" aria-labelledby={`g-${g.id}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 id={`g-${g.id}`}>{g.title}</h2><p className="text-soft">{KINDS[g.kind].label}</p></div>
              {g.caseId && g.caseState ? <Link href={`/cases/${g.caseId}`} className="grid justify-items-end gap-1"><Badge tone={STATE_TONE[g.caseState]}>{CASE_STATES[g.caseState]}</Badge><span className="link text-[.93rem]">{g.visitAt ? `সাক্ষাৎ ${showDayTime(g.visitAt)}` : g.dueAt ? `উত্তর ${showDayTime(g.dueAt)}-এর মধ্যে` : "অনুরোধ দেখুন"}</span></Link>
                : <Link href="/#find" className="link">এর জন্য সেবা খুঁজুন</Link>}
            </div>
            <div className="grid items-start gap-8 lg:grid-cols-2">
              <div className="grid gap-3"><h3>কাজ, {toBangla(g.tasks.filter((t) => t.done).length)}/{toBangla(g.tasks.length)} শেষ</h3>
                <ul className="grid gap-2">
                  {g.tasks.map((t) => (
                    <li key={t.id} className="flex items-start gap-3 border-b border-line pb-2">
                      <ActionForm action={toggleTask} tone="line" small className="shrink-0" hidden={{ taskId: t.id, done: t.done ? "no" : "yes" }}
                        submit={<>{t.done ? <CheckSquare aria-hidden className="size-5" /> : <Square aria-hidden className="size-5" />}<span className="sr-only">{t.done ? "আবার খুলুন" : "শেষ হয়েছে"}: {t.title}</span></>} />
                      <div className="min-w-0"><p className={t.done ? "text-soft line-through" : "font-medium"}>{t.title}</p>
                        <p className={`text-[.93rem] ${!t.done && t.dueOn < today ? "font-semibold text-rust" : "text-soft"}`}>{TASK_OWNERS[t.owner]} · {showDay(t.dueOn)}{!t.done && t.dueOn < today ? ", তারিখ পেরিয়েছে" : ""}</p></div>
                    </li>
                  ))}
                </ul>
                <details><summary className="btn btn-line btn-small w-fit">কাজ যোগ করুন</summary>
                  <ActionForm className="mt-4 grid gap-4" action={newTask} submit="কাজটি রাখুন" hidden={{ goalId: g.id }} resetOnOk>
                    <TextField id={`t-${g.id}`} label="কাজ" name="title" />
                    <div className="grid gap-4 sm:grid-cols-2"><SelectField id={`o-${g.id}`} label="কে করবেন" name="owner" options={TASK_OWNERS} /><TextField id={`d-${g.id}`} label="শেষ তারিখ" name="dueOn" type="date" min={today} /></div>
                  </ActionForm>
                </details>
              </div>
              <div className="grid gap-3"><h3>খরচ ও সহায়তা</h3>
                {g.costs.length > 0 ? <ul className="grid gap-2">
                  {g.costs.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                      <div><p className="font-medium">{c.label}</p><p className="text-[.93rem] text-soft">{c.kind === "cost" ? "খরচ" : c.confirmed ? "নিশ্চিত সহায়তা" : "সহায়তা, এখনো নিশ্চিত নয়"} · {PERIODS[c.period]}</p></div>
                      <div className="flex items-center gap-3"><span className={`font-bold ${c.kind === "support" && c.confirmed ? "text-teal" : ""}`}>{c.amount === null ? "জানা নেই" : `${c.kind === "support" ? "− " : ""}${taka(c.amount)}`}</span>
                        <ActionForm action={dropItem} tone="line" small className="" hidden={{ what: "cost", id: c.id }} submit={<>মুছুন<span className="sr-only">: {c.label}</span></>} /></div>
                    </li>
                  ))}
                </ul> : <p className="text-soft">কোনো খরচ লেখা হয়নি। যাতায়াত ও খাতা-কলমও ধরুন।</p>}
                <details><summary className="btn btn-line btn-small w-fit">খরচ বা সহায়তা যোগ করুন</summary>
                  <ActionForm className="mt-4 grid gap-4" action={newCost} submit="যোগ করুন" hidden={{ goalId: g.id }} resetOnOk>
                    <TextField id={`l-${g.id}`} label="কিসের জন্য" name="label" />
                    <div className="grid gap-4 sm:grid-cols-3"><SelectField id={`ck-${g.id}`} label="ধরন" name="kind" options={{ cost: "খরচ", support: "সহায়তা" }} /><TextField id={`am-${g.id}`} label="টাকা" name="amount" inputMode="numeric" /><SelectField id={`p-${g.id}`} label="কখন" name="period" options={PERIODS} /></div>
                    <p className="text-[.93rem] text-soft">খরচের অঙ্ক না জানলে ঘর খালি রাখুন। সেটি অজানা হিসেবেই দেখানো হবে।</p>
                    <label className="chip justify-self-start"><input type="checkbox" name="confirmed" value="yes" />সহায়তাটি লিখিতভাবে নিশ্চিত হয়েছে</label>
                  </ActionForm>
                </details>
              </div>
            </div>
            <details><summary className="link w-fit cursor-pointer">সাক্ষাতে যা জিজ্ঞাসা করবেন</summary><ul className="mt-2 grid list-disc gap-1 ps-6">{VISIT_QUESTIONS[g.kind].map((q) => <li key={q}>{q}</li>)}</ul></details>
            <details><summary className="link w-fit cursor-pointer">লক্ষ্যটি মুছুন</summary><div className="mt-2 grid gap-3"><p>এর কাজ ও খরচও মুছে যাবে। প্রতিষ্ঠানে পাঠানো অনুরোধ থেকে যাবে।</p><ActionForm action={dropItem} tone="risk" small submit="মুছে ফেলুন" hidden={{ what: "goal", id: g.id }} /></div></details>
          </section>
        ))}
        <section className="card grid gap-4" aria-labelledby="new"><h2 id="new">নতুন লক্ষ্য</h2>
          <ActionForm action={newGoal} submit="লক্ষ্য যোগ করুন" resetOnOk>
            <div className="grid gap-4 md:grid-cols-3"><TextField label="কী চান" name="title" id="goal-title" hint="শিশুর নাম লিখবেন না" />
              <SelectField label="কোন ধরনের সাহায্য" name="kind" id="goal-kind" empty="বেছে নিন" options={Object.fromEntries(keysOf(KINDS).map((k) => [k, KINDS[k].label]))} />
              {Object.keys(free).length > 0 && <SelectField label="কোন অনুরোধের সঙ্গে" name="caseId" id="goal-case" empty="এখনো অনুরোধ করিনি" options={free} />}</div>
          </ActionForm>
        </section>
        <section aria-labelledby="groups" className="grid gap-3"><h2 id="groups">একই পথের অন্য পরিবার</h2>
          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{groups.map((g) => <li key={g.name} className="border-t-4 border-amber pt-3"><h3>{g.name}</h3><p>{g.when}</p><p className="text-soft">যোগ দিতে কথা বলুন: {g.via}</p></li>)}</ul>
          <Notice><p>দলগুলো কাল্পনিক। এখানে শিশুর কোনো প্রোফাইল প্রকাশ হয় না, আর দল আপনার পরিকল্পনা দেখতে পায় না।</p></Notice>
        </section>
      </div>
    </div>
  );
}
