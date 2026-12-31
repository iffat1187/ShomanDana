import { AlertTriangle, CheckCircle2, CircleHelp, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";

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

export function PageHead({ title, children, aside }: { title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl"><h1>{title}</h1>{children && <div className="mt-1.5 text-soft">{children}</div>}</div>
      {aside}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-start gap-3 py-8">
      <CircleHelp aria-hidden className="size-7 text-teal" />
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="text-soft">{children}</div>}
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
    <div className="card">
      <p className="text-soft">{label}</p>
      <p className="mt-1 text-3xl font-bold text-teal">{value}</p>
      {note && <p className="mt-1 text-[.93rem] text-soft">{note}</p>}
    </div>
  );
}
