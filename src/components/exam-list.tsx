"use client";
import { Star } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EXAM_AREAS } from "@/domain/exam";
import { parseWhole, showDay, taka, toBangla } from "@/domain/format";
import { SelectField, TextField } from "./fields";
import { Badge, Empty } from "./ui";

export type ExamCard = { id: string; title: string; authority: string; area: string; applyBy: string; fee: number | null; first: string | null; revision: number };
const KEY = "sd-exams";

export function ExamList({ exams, today }: { exams: ExamCard[]; today: string }) {
  const [area, setArea] = useState("");
  const [from, setFrom] = useState("");
  const [fee, setFee] = useState("");
  const [only, setOnly] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    // The shortlist stays in this browser, so no account is needed.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(v)) setSaved(v.filter((x) => typeof x === "string")); } catch {}
  }, []);
  const toggle = (id: string) => {
    const next = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  };
  const [most, setMost] = useState<number | null>(null);
  const invalid = Boolean(fee.trim()) && parseWhole(fee) === null;
  function changeFee(raw: string) {
    setFee(raw);
    const amount = parseWhole(raw);
    if (!raw.trim() || amount !== null) setMost(amount);
  }
  const shown = exams.filter((e) => (!area || e.area === area) && (!from || (e.first !== null && e.first >= from)) && (most === null || (e.fee !== null && e.fee <= most)) && (!only || saved.includes(e.id)));
  const chosen = exams.filter((e) => saved.includes(e.id)).length;
  return (
    <div className="grid gap-6">
      <div className="card grid items-end gap-4 md:grid-cols-4">
        <SelectField label="এলাকা" name="area" empty="সব এলাকা" options={EXAM_AREAS} value={area} onChange={(e) => setArea(e.target.value)} />
        <TextField label="এই তারিখ থেকে" name="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <TextField label="সর্বোচ্চ ফি, টাকায়" name="fee" inputMode="numeric" value={fee} onChange={(e) => changeFee(e.target.value)}
          aria-invalid={invalid || undefined}
          hint={invalid && <span role="alert" className="text-rust">০ বা তার বেশি পূর্ণসংখ্যা লিখুন। {most === null ? "এখন ফি দিয়ে বাছাই হচ্ছে না।" : `আগের সীমা ${taka(most)} রাখা হয়েছে।`}</span>} />
        <label className="chip"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />শুধু আমার তালিকা, {toBangla(chosen)}টি</label>
      </div>
      <p aria-live="polite" className="font-semibold">{toBangla(shown.length)}টি পরীক্ষা{most !== null && exams.some((e) => e.fee === null) ? "। ফি লেখা নেই এমন পরীক্ষা বাদ আছে" : ""}</p>
      {!shown.length && <Empty title="এই শর্তে কোনো পরীক্ষা নেই"><p>একটি শর্ত তুলে আবার দেখুন।</p></Empty>}
      <ul className="grid gap-4 md:grid-cols-2">
        {shown.map((e) => {
          const late = e.applyBy < today, on = saved.includes(e.id);
          return (
            <li key={e.id} className="card grid gap-3">
              <div className="flex items-start justify-between gap-3"><h2 className="!text-[1.25rem]"><Link className="link" href={`/exams/${e.id}`}>{e.title}</Link></h2>
                <button type="button" aria-pressed={on} onClick={() => toggle(e.id)} className={`btn btn-small shrink-0 ${on ? "btn-amber" : "btn-line"}`}><Star aria-hidden className="size-4" fill={on ? "currentColor" : "none"} />{on ? "তালিকায় আছে" : "তালিকায় রাখুন"}<span className="sr-only">: {e.title}</span></button></div>
              <p className="text-soft">{e.authority} · {EXAM_AREAS[e.area as keyof typeof EXAM_AREAS]}</p>
              <p>{e.first ? `প্রথম পরীক্ষা ${showDay(e.first)}` : "তারিখ জানা নেই"} · {e.fee === null ? "ফি জানা নেই" : e.fee === 0 ? "ফি লাগে না" : `ফি ${taka(e.fee)}`}</p>
              <p><Badge tone={late ? "bad" : "good"}>{late ? `আবেদন বন্ধ, শেষ ছিল ${showDay(e.applyBy)}` : `আবেদনের শেষ তারিখ ${showDay(e.applyBy)}`}</Badge></p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
