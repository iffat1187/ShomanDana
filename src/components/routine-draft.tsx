"use client";
import { useState } from "react";
import { TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Badge } from "@/components/ui";
import { readRoutine, type Draft } from "@/domain/day";
import { toBangla } from "@/domain/format";
import { ownPaper } from "@/server/actions/exams";

const SAMPLE = "ভূগোল, ১২/০১/২০২৭, সকাল ১০টা থেকে ১টা, উত্তর কেন্দ্র\nইতিহাস, ১৪ জানুয়ারি ২০২৭, দুপুর ২:০০ - ৪:৩০, দক্ষিণ কেন্দ্র";

/** The text is read in this browser. Each line stays a draft until the person checks it and saves it. */
export function RoutineDraft() {
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  return (
    <div className="grid gap-4">
      <div><label className="label" htmlFor="routine">রুটিনের লেখা এখানে দিন, প্রতি লাইনে একটি পরীক্ষা</label><textarea id="routine" rows={4} className="input" value={text} onChange={(e) => setText(e.target.value)} /></div>
      <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-main btn-small" onClick={() => setDrafts(readRoutine(text))}>খসড়া তৈরি করুন</button><button type="button" className="btn btn-line btn-small" onClick={() => setText(SAMPLE)}>নমুনা লেখা বসান</button></div>
      <p role="status" className="text-soft empty:hidden">{drafts.length > 0 && `${toBangla(drafts.length)}টি খসড়া। মিলিয়ে দেখে একটি একটি করে রাখুন। না রাখলে সময়সূচিতে যাবে না।`}</p>
      {drafts.map((d, i) => {
        const at = (t: string) => (d.day && t ? `${d.day}T${t}` : ""), k = `d${i}`;
        return <ActionForm key={`${i}${JSON.stringify(d)}`} action={ownPaper} small submit="মিলিয়েছি, সময়সূচিতে রাখুন" className="grid gap-4 rounded-xl border-2 border-dashed border-amber p-4"><p className="flex flex-wrap items-center justify-between gap-2"><strong>{d.subject || "বিষয় পাওয়া যায়নি"}</strong><Badge tone="warn">খসড়া{(!d.day || !d.start || !d.end || !d.place) && ", ফাঁকা ঘর পূরণ করুন"}</Badge></p>
          <div className="grid gap-4 sm:grid-cols-2"><TextField id={`${k}s`} label="বিষয়" name="subject" defaultValue={d.subject} /><TextField id={`${k}p`} label="কেন্দ্র" name="place" defaultValue={d.place} /><TextField id={`${k}r`} label="পৌঁছানো" name="reportAt" type="datetime-local" defaultValue={at(d.start)} hint="রুটিনে না থাকলে শুরুর সময় বসে, দেখে নিন" /><TextField id={`${k}a`} label="শুরু" name="startAt" type="datetime-local" defaultValue={at(d.start)} /><TextField id={`${k}e`} label="শেষ" name="endAt" type="datetime-local" defaultValue={at(d.end)} /></div></ActionForm>;
      })}
    </div>
  );
}
