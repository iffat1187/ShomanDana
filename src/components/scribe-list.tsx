import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { toBangla } from "@/domain/format";
import { LANGUAGES, SCRIBE_LEVELS } from "@/domain/options";
import type { PublicScribeMatch } from "@/server/places";
import { Badge } from "./ui";

export function ScribeList({ found, href }: { found: PublicScribeMatch[]; href: (id: string) => string }) {
  const free = found.filter((f) => !f.reasons.length);
  const rest = found.filter((f) => f.reasons.length);
  return (
    <div className="grid gap-4">
      <ul className="grid gap-3 sm:grid-cols-2">
        {free.map(({ scribe: s }) => (
          <li key={s.id} className="card grid gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-head text-[1.2rem] font-bold">{s.code}</h4><Badge tone="good">সেদিন ফাঁকা</Badge></div>
            <p>{SCRIBE_LEVELS[s.level]}তে পড়েন, নিয়মে মেলে</p>
            <p className="text-soft">লেখেন: {s.languages.map((l) => LANGUAGES[l]).join(", ")}<br />স্বচ্ছন্দ: {s.subjects}</p>
            <Link href={href(s.id)} className="btn btn-main btn-small mt-1 justify-self-start">স্কুলের মাধ্যমে অনুরোধ করুন<span className="sr-only">: {s.code}</span><ArrowRight aria-hidden className="size-4" /></Link>
          </li>
        ))}
      </ul>
      {!free.length && <p className="font-semibold">এই তারিখে নিয়মে মেলে এমন কেউ ফাঁকা নেই।</p>}
      {rest.length > 0 && (
        <details className="card"><summary className="link w-fit">কেন {toBangla(rest.length)} জনকে বাদ দেওয়া হলো</summary>
          <ul className="mt-3 grid gap-3">
            {rest.map(({ scribe: s, reasons }) => (
              <li key={s.id}><strong>{s.code}</strong>, {SCRIBE_LEVELS[s.level]}
                <ul>{reasons.map((r) => <li key={r} className="flex gap-2 text-soft"><X aria-hidden className="mt-1.5 size-4 shrink-0 text-rust" />{r}</li>)}</ul></li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
