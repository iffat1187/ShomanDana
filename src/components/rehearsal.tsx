"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { ReadAloud } from "@/components/read-aloud";
import { Notice } from "@/components/ui";

type Step = { title: string; text: string; ask?: string; options?: { text: string; good: boolean; why: string }[] };

/** A practice run. Nothing is saved or sent, and a wrong choice only explains itself. */
export function Rehearsal({ centre, place, meeting, gate, path, report, entryId }: { centre: string; place: string; meeting: string; gate: string | null; path: string | null; report: string; entryId: string }) {
  const desk = meeting || "অভ্যর্থনা ডেস্ক";
  const steps: Step[] = [
    { title: "বাড়ি থেকে বের হওয়া", text: `${report}-এর মধ্যে ${centre}-এ পৌঁছাতে হবে। সঙ্গে নিন প্রবেশপত্র, কলম, পানি ও দরকারি যন্ত্র।`, ask: "রাস্তায় আটকে গেলেন। কী করবেন?", options: [{ text: "অ্যাপে “সাহায্য চাই” খুলব", good: true, why: "একজন কর্মকর্তা জানবেন, আর আপনি রওনা চালিয়ে যাবেন।" }, { text: "ফিরে যাব", good: false, why: "দেরি হলেও কেন্দ্রে যান। সেখানেই সিদ্ধান্ত হবে।" }] },
    { title: "গেটে পৌঁছানো", text: `${gate ? `গেট: ${gate}।` : "গেটের তথ্য কেউ দেখে আসেনি, গার্ডকে জিজ্ঞেস করুন।"} ${path ? `পথ: ${path}।` : "ভেতরের পথ জানা নেই, কাউকে সঙ্গে যেতে বলুন।"}`, ask: "প্রথমে কোথায় যাবেন?", options: [{ text: `${desk}-এ, প্রবেশপত্র দেখাতে`, good: true, why: "সেখানে হাজিরা হবে, আর শ্রুতিলেখকের সঙ্গে দেখা হবে।" }, { text: "সরাসরি কক্ষে", good: false, why: "আগে হাজিরা দিলে সহায়তা না এলে কর্মীরা সঙ্গে সঙ্গে জানতে পারবেন।" }] },
    { title: "কক্ষ বদলে গেছে", text: `অনুশীলনের জন্য ধরুন, ${place}-এর দরজায় লেখা “অন্য কক্ষে যান”। এটি শুধু মহড়া, সত্যি বদল হলে সময়সূচিতে দেখাবে।`, ask: "কী করবেন?", options: [{ text: `${desk}-এ ফিরে নতুন কক্ষ জেনে নেব`, good: true, why: "কর্মী নতুন কক্ষ লিখে দেবেন বা সঙ্গে যাবেন। সিঁড়ি থাকলে নিচতলা চাইতে পারেন।" }, { text: "নিজে খুঁজতে থাকব", good: false, why: "সময় নষ্ট হতে পারে। কর্মীকে জিজ্ঞেস করা আপনার অধিকার।" }] },
    { title: "সহায়তা আসেনি", text: "শ্রুতিলেখক বা দরকারি যন্ত্র না এলে পরীক্ষা বাতিল হয় না।", ask: "কী বলবেন?", options: [{ text: "“আমার সহায়তা দরকার”", good: true, why: "এটুকুই যথেষ্ট। কারণ বলতে হবে না। অ্যাপ থেকেও এক চাপে জানানো যায়।" }, { text: "কিছু বলব না, নিজে লিখব", good: false, why: "অনুমোদিত সহায়তা ছাড়া শুরু করবেন না। আগে কর্মীকে বলুন।" }] },
  ];
  const [at, setAt] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const go = (n: number | null) => { setAt(n); setPicked(null); setTimeout(() => head.current?.focus()); };
  if (at === null) return <button type="button" className="btn btn-line justify-self-start" onClick={() => go(0)}>মহড়া শুরু করুন</button>;
  const step = steps[at];
  if (!step) return <div className="grid gap-3"><h3 ref={head} tabIndex={-1} className="outline-none">মহড়া শেষ</h3><p>আসল দিনে আটকে গেলে <Link className="link" href={`/help?kind=absent&entry=${entryId}`}>সাহায্য চাই</Link> পেজ খুলুন।</p><button type="button" className="btn btn-line btn-small justify-self-start" onClick={() => go(0)}>আবার করুন</button></div>;
  const choice = picked === null ? null : step.options![picked]!;
  return (
    <div className="grid gap-4 rounded-xl border-2 border-teal p-4"><p className="font-semibold text-teal">ধাপ {(at + 1).toLocaleString("bn-BD")}/{steps.length.toLocaleString("bn-BD")}</p><h3 ref={head} tabIndex={-1} className="outline-none">{step.title}</h3><p>{step.text}</p><ReadAloud text={`${step.title}। ${step.text} ${step.ask}`} />
      <fieldset><legend className="label">{step.ask}</legend><div className="grid gap-2">{step.options!.map((o, i) => <label key={o.text} className="chip !justify-start"><input type="radio" name={`r${at}`} checked={picked === i} onChange={() => setPicked(i)} />{o.text}</label>)}</div></fieldset>
      <div role="status" className="empty:hidden">{choice && <Notice tone={choice.good ? "good" : "warn"} title={choice.good ? "ঠিক আছে" : "আরেকটি উপায় ভালো"}><p>{choice.why}</p></Notice>}</div>
      <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-main btn-small" onClick={() => go(at + 1)}>পরের ধাপ</button><button type="button" className="btn btn-line btn-small" onClick={() => go(null)}>বন্ধ করুন</button></div></div>
  );
}
