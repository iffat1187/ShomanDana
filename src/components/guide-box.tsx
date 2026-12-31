"use client";
import { LoaderCircle, MessageCircleQuestion } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Answer } from "@/domain/guide";
import { askGuide } from "@/server/actions/support";
import { TextArea } from "./fields";
import { ReadAloud } from "./read-aloud";
import { Notice } from "./ui";
import { VoiceQuestion } from "./voice";

const EXAMPLES = ["ছবি দিয়ে পড়ায় এমন স্কুলে মাসে কত খরচ?", "ছেলে কাজ করে, আবার স্কুলে যেতে চায়", "যোগাযোগের থেরাপি কোথায়?", "পরীক্ষার শ্রুতিলেখক কোথায় পাব?"];

/** The whole answer in reading order. Sources and dates are on the page as text too. */
const spoken = (a: Answer) => [a.text, ...a.facts.flatMap((f) => [f.title, ...f.lines, `উৎস: ${f.org}, ${f.checked}`]), ...a.withheld.map((w) => `${w.title} নিয়ে তথ্য দেওয়া হলো না। ${w.reason}`)].join("। ");

export function GuideBox() {
  const [q, setQ] = useState("");
  const [response, setResponse] = useState<{ question: string; answer: Answer } | null>(null);
  const a = response?.question === q ? response.answer : null;
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (a) heading.current?.focus(); }, [a]);
  const ask = (text: string) => {
    setResponse(null);
    if (!text.trim()) { setError("একটি প্রশ্ন লিখুন।"); return; }
    setError("");
    start(async () => {
      try { setResponse({ question: text, answer: await askGuide(text) }); }
      catch { setError("সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।"); }
    });
  };
  return (
    <div className="grid gap-6">
      <form ref={form} className="card grid gap-4" noValidate onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <VoiceQuestion onText={(text) => { setQ(text.slice(0, 300)); setError(""); form.current?.querySelector("textarea")?.focus(); }} />
        <TextArea label="আপনার প্রশ্ন" name="q" maxLength={300} value={q} onChange={(e) => setQ(e.target.value)} hint="নাম, ফোন বা ঠিকানা লিখবেন না। প্রশ্ন কোথাও জমা হয় না।" />
        <div className="flex flex-wrap gap-2">{EXAMPLES.map((x) => <button key={x} type="button" className="chip text-start" onClick={() => { setQ(x); ask(x); }}>{x}</button>)}</div>
        <div role="alert" className="empty:hidden">{error && <p className="rounded-xl bg-blush p-3 font-semibold text-rust">{error}</p>}</div>
        <button className="btn btn-main justify-self-start" disabled={pending}>{pending ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <MessageCircleQuestion aria-hidden className="size-5" />}উত্তর খুঁজুন</button>
      </form>
      {a && (
        <section aria-labelledby="answer" className="grid gap-4">
          <h2 id="answer" ref={heading} tabIndex={-1}>{a.type === "facts" ? "যাচাই করা তথ্য" : a.type === "urgent" ? "এখনই ফোন করুন" : "একজন মানুষের সঙ্গে কথা বলুন"}</h2>
          <ReadAloud key={response?.question} text={spoken(a)} />
          <Notice tone={a.type === "facts" ? "good" : a.type === "urgent" ? "bad" : "warn"}><p>{a.text}</p></Notice>
          {a.facts.map((f) => (
            <article key={f.serviceId} className="card grid gap-2"><h3><Link href={`/services/${f.serviceId}`} className="link">{f.title}</Link></h3>
              <ul className="list-disc ps-5">{f.lines.map((l) => <li key={l}>{l}</li>)}</ul>
              <p className="border-t border-line pt-2 text-[.93rem] text-soft">উৎস: {f.org}-এর যাচাই করা তথ্য, {f.checked}</p></article>
          ))}
          {a.withheld.map((w) => <p key={w.title} className="text-soft">“{w.title}” নিয়ে তথ্য দেওয়া হলো না। {w.reason}।</p>)}
          {a.type === "handoff" && <div className="card"><h3>সরাসরি যেতে পারেন</h3><p>শিক্ষা সহায়তা ঘ (কাল্পনিক), সাভার কেন্দ্র। শনি থেকে বৃহস্পতি, সকাল ১০টা থেকে বিকেল ৪টা। কাগজপত্র বা ফোন ছাড়াই আসা যায়।</p><Link href="/#find" className="link">অথবা নিজে সেবা খুঁজুন</Link></div>}
        </section>
      )}
    </div>
  );
}
