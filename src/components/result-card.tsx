import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, CalendarCheck, Check, HelpCircle, MapPin, Wallet, X } from "lucide-react";
import { showDay, taka } from "@/domain/format";
import type { Match, ServiceFacts } from "@/domain/match";
import { AREAS, KINDS, PERIODS } from "@/domain/options";
import { KIND_SCENES } from "./art/scenes";
import { Badge } from "./ui";

export const GROUPS = { now: { tone: "good", label: "এখন আবেদন" }, ask: { tone: "warn", label: "আগে জেনে নিন" }, blocked: { tone: "bad", label: "এখন সম্ভব নয়" } } as const;

export function fee(s: Pick<ServiceFacts, "feeBdt" | "feePeriod">): string {
  if (s.feeBdt === null) return "খরচ জানা নেই";
  return s.feeBdt === 0 ? "বিনা মূল্যে" : `${PERIODS[s.feePeriod]} ${taka(s.feeBdt)}`;
}

export function Reasons({ result }: { result: Match["result"] }) {
  const rows = [
    ...result.blocks.map((t) => ({ t, Icon: X, c: "text-rust" })),
    ...result.asks.map((t) => ({ t, Icon: HelpCircle, c: "text-ask" })),
    ...result.fits.map((t) => ({ t, Icon: Check, c: "text-teal" })),
  ];
  return (
    <ul className="grid gap-1.5">
      {rows.map(({ t, Icon, c }) => <li key={t} className="flex gap-2"><Icon aria-hidden className={`mt-1.5 size-4 shrink-0 ${c}`} />{t}</li>)}
    </ul>
  );
}

export function ResultCard({ match, href, action = "বিস্তারিত দেখুন", onLeave, children }: { match: Match; href: string; action?: string; onLeave?: () => void; children?: ReactNode }) {
  const { service: s, result } = match;
  const Scene = KIND_SCENES[s.kind];
  return (
    <article className="card overflow-hidden !p-0 md:grid md:grid-cols-[14rem_1fr]">
      <div className="aspect-[400/170] md:aspect-auto"><Scene /></div>
      <div className="grid gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone={GROUPS[result.group].tone}>{GROUPS[result.group].label}</Badge>
        <span className="text-[.93rem] text-soft">{KINDS[s.kind].label}</span>
      </div>
      <div><h3 id={`service-${s.id}`} tabIndex={-1} className="text-[1.2rem]">{s.title}</h3><p className="text-soft">{s.orgName}</p></div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 font-medium">
        <li className="flex items-center gap-1.5"><Wallet aria-hidden className="size-4 text-teal" />{fee(s)}</li>
        <li className="flex items-center gap-1.5"><MapPin aria-hidden className="size-4 text-teal" />{AREAS[s.area]}</li>
        {s.check && <li className="flex items-center gap-1.5"><CalendarCheck aria-hidden className="size-4 text-teal" />যাচাই {showDay(s.check.checkedAt)}</li>}
      </ul>
      <Reasons result={result} />
      <div className="flex flex-wrap items-start gap-2">
        <Link href={href} onClick={onLeave} className={`btn ${result.group === "now" ? "btn-main" : "btn-line"}`}>
          {action}<span className="sr-only">: {s.title}</span><ArrowRight aria-hidden className="size-4" />
        </Link>
        {children}
      </div>
      </div>
    </article>
  );
}
