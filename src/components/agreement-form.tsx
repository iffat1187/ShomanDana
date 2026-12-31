"use client";
import { Building2, CalendarDays, Clock, DoorOpen, Hash, Info, MapPin, ReceiptText, Signpost } from "lucide-react";
import { useState } from "react";
import { ActionForm } from "@/components/form";
import { ReadAloud } from "@/components/read-aloud";
import { FIELDS, showValue, type Field } from "@/domain/agreement";
import { send } from "@/server/actions/agreements";

const ICONS = { date: CalendarDays, start: Clock, centre: Building2, room: Hash, meeting: MapPin };
const PLACES: Record<string, typeof MapPin> = { "অভ্যর্থনা ডেস্ক": ReceiptText, "মূল গেট": DoorOpen, "পাশের গেট": Signpost, "তথ্যকেন্দ্র": Info };

/** Five questions. Pictures always carry their name, and the plain list asks for the same answers. */
export function AgreementForm({ id, round, fields, centres, meetings }: { id: string; round: number; fields: Field[]; centres: string[]; meetings: string[] }) {
  const [pictures, setPictures] = useState(true);
  const [values, setValues] = useState<Partial<Record<Field, string>>>({});
  const set = (f: Field, v: string) => setValues((old) => ({ ...old, [f]: v }));
  const options: Partial<Record<Field, string[]>> = { centre: centres, meeting: meetings };
  return (
    <div className="card grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <fieldset className="flex flex-wrap gap-2"><legend className="sr-only">কীভাবে উত্তর দেবেন</legend>
          {[["p", "ছবি ও লেখা"], ["t", "শুধু লেখা"]].map(([k, t]) => <label key={k} className="chip"><input type="radio" name="mode" checked={pictures === (k === "p")} onChange={() => setPictures(k === "p")} />{t}</label>)}</fieldset>
        <ReadAloud text={fields.map((f) => `${FIELDS[f].ask}${options[f] ? ` ${options[f]!.join(", ")}।` : ""}`).join(" ")} />
      </div>
      <ActionForm key={round} action={send} submit="আমার উত্তর রাখুন" hidden={{ id, round }} className="grid gap-7">
        {fields.map((f) => {
          const Icon = ICONS[f], list = options[f];
          const label = <>{pictures && <span className="me-2 inline-grid size-11 place-items-center rounded-xl bg-mint align-middle text-teal-deep"><Icon aria-hidden className="size-6" /></span>}{FIELDS[f].ask}</>;
          if (list && pictures) return (
            <fieldset key={f}><legend className="label">{label}</legend><div className="mt-1 grid gap-2.5 sm:grid-cols-2">{list.map((v) => {
              const Place = PLACES[v] ?? Icon;
              return <label key={v} className="chip !min-h-16 !justify-start text-[1.05rem]"><input type="radio" name={f} value={v} checked={values[f] === v} onChange={() => set(f, v)} /><Place aria-hidden className="size-7 shrink-0 text-teal" />{v}</label>;
            })}</div></fieldset>);
          return (
            <div key={f}><label className="label" htmlFor={f}>{label}</label>
              {list ? <select id={f} name={f} className="input" value={values[f] ?? ""} onChange={(e) => set(f, e.target.value)}><option value="">বেছে নিন</option>{list.map((v) => <option key={v}>{v}</option>)}</select>
                : <input id={f} name={f} className="input max-w-xs" type={f === "date" ? "date" : f === "start" ? "time" : "text"} value={values[f] ?? ""} onChange={(e) => set(f, e.target.value)} />}
              {!list && values[f] && <p className="mt-2 text-[1.3rem] font-bold text-teal" aria-live="polite">{showValue(f, values[f]!)}</p>}</div>);
        })}
      </ActionForm>
    </div>
  );
}
