"use client";
import { useState } from "react";
import { COST_LINES, budget, slack, type CostKey, type Costs } from "@/domain/exam";
import { fromDhakaInput, parseWhole, taka, toBangla } from "@/domain/format";
import { keysOf } from "@/domain/options";
import { journey } from "@/server/actions/exams";
import { SelectField, TextField } from "./fields";
import { ActionForm } from "./form";
import { Notice } from "./ui";

type Pair = { key: string; label: string; finish: string; report: string };
const START = { travel: "৬০", delay: "১৫", rest: "১০", fare: "", helper: "", food: "", stay: "", funds: "" };

/** Works without an account. The sums run in the browser and are checked again on the server when saved. */
export function JourneyForm({ pairs, chosen, finish, report }: { pairs: Pair[]; chosen?: string; finish: string; report: string }) {
  const first = pairs.find((p) => p.key === chosen) ?? pairs[0];
  const [pair, setPair] = useState(first?.key ?? "");
  const [times, setTimes] = useState({ finish: first?.finish ?? finish, report: first?.report ?? report });
  const [v, setV] = useState(START);
  const field = (k: keyof typeof START) => ({ name: k, value: v[k], inputMode: "numeric" as const, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value }) });
  const a = fromDhakaInput(times.finish), b = fromDhakaInput(times.report);
  const n = { travel: parseWhole(v.travel), delay: parseWhole(v.delay), rest: parseWhole(v.rest) };
  const ready = a && b && n.travel !== null && n.delay !== null && n.rest !== null;
  const left = ready ? slack(a, b, n as Record<keyof typeof n, number>) : null;
  const costs = Object.fromEntries(keysOf(COST_LINES).map((k) => [k, parseWhole(v[k])])) as Costs;
  const funds = parseWhole(v.funds);
  const invalid = (k: CostKey | "funds") => Boolean(v[k].trim()) && (k === "funds" ? funds : costs[k]) === null;
  const hasError = invalid("funds") || keysOf(COST_LINES).some(invalid);
  const money = (k: CostKey | "funds") => ({
    ...field(k), "aria-invalid": invalid(k) || undefined,
    hint: invalid(k) && <span role="alert" className="text-rust">০ বা তার বেশি পূর্ণসংখ্যা লিখুন।</span>,
  });
  const sum = budget(costs, funds);
  const any = keysOf(COST_LINES).some((k) => costs[k] !== null);
  const partial = sum.unknown.length > 0;
  const costTitle = sum.short ? `${partial ? "অন্তত " : ""}${taka(sum.short)} কম আছে`
    : !partial ? `মোট খরচ ${taka(sum.total)}`
    : any ? `খরচ অন্তত ${taka(sum.total)}` : "খরচ লেখা হয়নি";
  const fields = (
    <>
      {pairs.length > 0 ? (
        <SelectField label="কোন দুটি পরীক্ষার মাঝে" name="pair" options={Object.fromEntries(pairs.map((p) => [p.key, p.label]))} value={pair} onChange={(e) => { const p = pairs.find((x) => x.key === e.target.value)!; setPair(p.key); setTimes({ finish: p.finish, report: p.report }); }} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2"><TextField label="প্রথম পরীক্ষা আসলে কখন শেষ" name="finish" type="datetime-local" hint="বাড়তি সময়সহ" value={times.finish} onChange={(e) => setTimes({ ...times, finish: e.target.value })} /><TextField label="পরেরটিতে কখন পৌঁছাতে হবে" name="report" type="datetime-local" value={times.report} onChange={(e) => setTimes({ ...times, report: e.target.value })} /></div>
      )}
      <div className="grid gap-4 sm:grid-cols-3"><TextField label="পথে, মিনিট" {...field("travel")} /><TextField label="দেরির জন্য, মিনিট" {...field("delay")} /><TextField label="বিশ্রাম, মিনিট" {...field("rest")} /></div>
      <div role="status">{left === null ? <Notice tone="warn"><p>সব সময় ও মিনিট ঠিকভাবে লিখুন।</p></Notice>
        : <Notice tone={left < 0 ? "bad" : left < 10 ? "warn" : "good"} title={left < 0 ? `${toBangla(-left)} মিনিট কম পড়ছে` : `হাতে ${toBangla(left)} মিনিট থাকে`}><p>{left < 0 ? "এই পথে সময়মতো পৌঁছানো যাবে না।" : left < 10 ? "খুব কম সময়। একটু দেরি হলেই সমস্যা হতে পারে।" : "এটি হিসাব, রাস্তার নিশ্চয়তা নয়।"}</p></Notice>}</div>
      <fieldset><legend className="mb-2 font-bold">খরচ, টাকায়</legend><div className="grid grid-cols-2 gap-4 lg:grid-cols-5">{keysOf(COST_LINES).map((k: CostKey) => <TextField key={k} label={COST_LINES[k]} {...money(k)} />)}<TextField label="হাতে আছে" {...money("funds")} /></div></fieldset>
      {!hasError && (any || funds !== null) && <div role="status"><Notice tone={sum.short ? "bad" : partial ? "warn" : "good"} title={costTitle}>
        {sum.short ? <p>খরচ {taka(sum.total)}, হাতে {taka(funds!)}।</p> : sum.left !== null && <p>খরচের পর {taka(sum.left)} থাকবে।</p>}{partial && <p>এখনো লেখা হয়নি: {sum.unknown.join(", ")}। তাই আসল খরচ বেশি হতে পারে। না লাগলে ০ লিখুন।</p>}</Notice></div>}
    </>
  );
  return pairs.length > 0
    ? <ActionForm action={journey} disabled={hasError || !ready} submit="এই পথটি রাখুন"><TextField label="পথের নাম" name="label" hint="যেমন: স্কুলের ভ্যানে, বাসে" />{fields}</ActionForm>
    : <div className="grid gap-4">{fields}</div>;
}
