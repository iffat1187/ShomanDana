import Link from "next/link";
import { Badge } from "@/components/ui";
import { AGREEMENT_STATES, END_REASONS, FIELDS, showValue, type Compared } from "@/domain/agreement";
import type { AgreementLine } from "@/server/agreements";

const RESULT = { ok: ["good", "মিলেছে"], mismatch: ["bad", "মেলেনি"], review: ["warn", "অফিস দেখবে"] } as const;

/** Both answers beside the office notice. The last column says the result in words. */
export function CompareTable({ rows, one, two }: { rows: Compared[]; one: string; two: string }) {
  return (
    <div className="relative overflow-x-auto" role="region" aria-label="মিলিয়ে দেখার টেবিল" tabIndex={0}><table className="table min-w-[38rem]"><caption className="sr-only">দুজনের উত্তর ও অফিসের বিজ্ঞপ্তি পাশাপাশি</caption>
      <thead><tr><th scope="col">তথ্য</th><th scope="col">{one}</th><th scope="col">{two}</th><th scope="col">অফিসের বিজ্ঞপ্তি</th><th scope="col">ফল</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.field}><th scope="row">{FIELDS[r.field].label}</th><td>{showValue(r.field, r.one)}</td><td>{showValue(r.field, r.two)}</td><td><strong>{showValue(r.field, r.office)}</strong></td><td><Badge tone={RESULT[r.state][0]}>{RESULT[r.state][1]}</Badge></td></tr>)}</tbody></table></div>
  );
}

export function AgreementBadge({ a }: { a: AgreementLine }) {
  if (!a.live) return <Badge tone="bad">{a.endReason ? END_REASONS[a.endReason] : "পুরোনো, আর চলে না"}</Badge>;
  return <Badge tone={a.state === "done" ? "good" : "warn"}>{AGREEMENT_STATES[a.state]}</Badge>;
}

export function AgreementLink({ a }: { a?: AgreementLine }) {
  if (!a) return null;
  return <p className="flex flex-wrap items-center gap-3"><Link href={`/agreements/${a.id}`} className="btn btn-line btn-small">নির্ভুল: তথ্য মিলিয়ে নিন<span className="sr-only">, {a.title}</span></Link><AgreementBadge a={a} /></p>;
}
