import { AlertTriangle, CheckCircle2, CircleHelp, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Picture, placeOf, type PersonPic } from "./people";
import { Landscape, Postcard, SideView } from "./scenery";

export type Tone = "good" | "warn" | "bad" | "plain";
const TONES: Record<Tone, string> = {
  good: "bg-mint text-teal-deep", warn: "bg-sand text-ink", bad: "bg-blush text-rust", plain: "bg-plain text-ink",
};
const ICONS = { good: CheckCircle2, warn: AlertTriangle, bad: XCircle, plain: Info };

export function Badge({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  const Icon = ICONS[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[.9rem] font-semibold leading-snug ${TONES[tone]}`}>
      <Icon aria-hidden className="size-4 shrink-0" />{children}
    </span>
  );
}

export function Notice({ tone = "plain", title, children }: { tone?: Tone; title?: string; children?: ReactNode }) {
  const Icon = ICONS[tone];
  return (
    <div className={`flex gap-3 rounded-xl p-4 ${TONES[tone]}`}>
      <Icon aria-hidden className="mt-1 size-5 shrink-0" />
      <div className="min-w-0">{title && <p className="font-bold">{title}</p>}{children}</div>
    </div>
  );
}

/** The title over a full-width view of the country. It opens every page. */
export function PageHead({ title, who, children, aside }: { title: string; who: PersonPic; children?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="page-head">
      <Landscape place={placeOf(who)}><div className="wrap"><span className="mates"><Picture who={who === "family" || who === "talk" ? "therapy" : "family"} /></span><Picture who={who} /></div></Landscape>
      <div className="wrap words">
        <h1>{title}</h1>{children && <div className="mt-1.5 text-[1.05rem]">{children}</div>}
        {aside && <div className="mt-4">{aside}</div>}
      </div>
    </div>
  );
}

/** One column of content with a view beside it, so the page is full on both sides. */
export function Beside({ who, children }: { who: PersonPic; children: ReactNode }) {
  return <div className="beside"><div className="min-w-0">{children}</div><SideView place={placeOf(who)}><Picture who={who} /></SideView></div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card empty">
      <div className="grid content-center justify-items-start gap-3 p-6">
        <CircleHelp aria-hidden className="size-7 text-teal" />
        <p className="text-lg font-bold">{title}</p>
        {children && <div className="text-soft">{children}</div>}
      </div>
      <Postcard place="school"><Picture who="reentry" /></Postcard>
    </div>
  );
}

/** Facts in label and value pairs, readable at any width. */
export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(8rem,auto)_1fr]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents"><dt className="text-soft max-sm:-mb-2.5">{k}</dt><dd className="font-medium">{v}</dd></div>
      ))}
    </dl>
  );
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card stat">
      <p className="text-soft">{label}</p>
      <p className="mt-1 text-3xl font-bold text-teal">{value}</p>
      {note && <p className="mt-1 text-[.93rem] text-soft">{note}</p>}
    </div>
  );
}
