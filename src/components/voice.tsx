"use client";
import { Mic, Square, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Notice } from "./ui";

/** The part of the browser's speech recognition used here. TypeScript has no types for it. */
type Recognizer = {
  lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void;
  onstart: (() => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
};
type Maker = new () => Recognizer;
const maker = () => {
  const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const never = () => () => {};
const LIMIT = 20_000;
const TYPE = "নিচের ঘরে লিখেও প্রশ্ন করতে পারেন।";
const PROBLEMS: Record<string, string> = {
  "not-allowed": `মাইক্রোফোনের অনুমতি পাওয়া যায়নি। ${TYPE}`, "service-not-allowed": `এই ব্রাউজার কথা থেকে লেখা বন্ধ রেখেছে। ${TYPE}`,
  "audio-capture": `মাইক্রোফোন পাওয়া যায়নি। ${TYPE}`, "no-speech": `কোনো কথা শোনা যায়নি। আবার বলুন, অথবা লিখুন।`,
  network: `ব্রাউজারের কথা লেখার সেবায় পৌঁছানো যায়নি। ${TYPE}`, "language-not-supported": `এই ব্রাউজারে বাংলা কথা লেখা যায় না। ${TYPE}`,
};

/** Turns speech into text that the person still has to read, correct and send. Nothing is stored. */
export function VoiceQuestion({ onText }: { onText: (text: string) => void }) {
  const able = useSyncExternalStore(never, () => Boolean(maker()), () => null);
  const [state, setState] = useState<"idle" | "notice" | "waiting" | "listening">("idle");
  const [said, setSaid] = useState("");
  const live = useRef<Recognizer | null>(null);
  const timer = useRef<number>(undefined);
  const first = useRef<HTMLButtonElement>(null);

  const release = () => {
    window.clearTimeout(timer.current);
    const old = live.current;
    live.current = null;
    old?.abort();
  };
  useEffect(() => {
    // Leaving the page or the tab always turns the microphone off.
    const away = () => { if (document.hidden && live.current) { release(); setState("idle"); setSaid(`শোনা থেমে গেছে। ${TYPE}`); } };
    document.addEventListener("visibilitychange", away);
    return () => { document.removeEventListener("visibilitychange", away); release(); };
  }, []);

  const finish = (message: string) => { release(); flushSync(() => { setState("idle"); setSaid(message); }); first.current?.focus(); };
  const listen = () => {
    const Make = maker();
    if (!Make) return;
    window.speechSynthesis?.cancel();
    const mic = new Make();
    let text = "";
    live.current = mic;
    mic.lang = "bn-BD"; mic.continuous = false; mic.interimResults = false;
    mic.onstart = () => { if (live.current !== mic) return; setState("listening"); timer.current = window.setTimeout(() => mic.stop(), LIMIT); };
    mic.onresult = (e) => { text = Array.from(e.results, (r) => r[0]?.transcript ?? "").join(" ").trim(); };
    mic.onerror = (e) => { if (live.current === mic) finish(PROBLEMS[e.error] ?? `শোনা থেমে গেছে। ${TYPE}`); };
    mic.onend = () => {
      if (live.current !== mic) return;
      if (!text) { finish(PROBLEMS["no-speech"]!); return; }
      release(); setState("idle");
      setSaid("যা শোনা গেছে তা নিচের ঘরে লেখা হয়েছে। পড়ে ঠিক করুন, তারপর “উত্তর খুঁজুন” চাপুন।");
      onText(text);
    };
    setSaid(""); setState("waiting");
    try { mic.start(); } catch { finish(`শোনা শুরু করা যায়নি। ${TYPE}`); }
  };

  if (able === null) return null;
  if (!able) return <p className="text-soft">এই ব্রাউজারে বলে প্রশ্ন করা যায় না। {TYPE}</p>;
  return (
    <div className="grid gap-3">
      {state === "idle" && <button ref={first} type="button" className="btn btn-line justify-self-start" onClick={() => { setSaid(""); setState("notice"); }}><Mic aria-hidden className="size-5" />বলে প্রশ্ন করুন</button>}
      {state === "notice" && (
        <Notice tone="warn" title="মাইক্রোফোন চালুর আগে">
          <p>আপনার ব্রাউজার কথাগুলো লেখার জন্য বাইরের সার্ভারে পাঠাতে পারে। সমান ডানা শব্দ বা লেখা জমা রাখে না। নাম, ফোন, ঠিকানা বা রোগের কথা বলবেন না।</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" autoFocus className="btn btn-main" onClick={listen}><Mic aria-hidden className="size-5" />বুঝেছি, শুরু করুন</button>
            <button type="button" className="btn btn-line" onClick={() => finish("")}>বাতিল</button>
          </div>
        </Notice>
      )}
      {(state === "waiting" || state === "listening") && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-mint p-4">
          <p role="status" className="me-auto flex items-center gap-2 font-bold"><Mic aria-hidden className="size-5" />{state === "waiting" ? "মাইক্রোফোনের অনুমতির অপেক্ষা" : "শুনছি, এখন বলুন"}</p>
          {state === "listening" && <button type="button" className="btn btn-main" onClick={() => live.current?.stop()}><Square aria-hidden className="size-4" />থামান</button>}
          <button type="button" className="btn btn-line" onClick={() => finish("বাতিল হয়েছে। কিছু লেখা হয়নি।")}><X aria-hidden className="size-5" />বাতিল</button>
        </div>
      )}
      <p role="status" className="font-semibold empty:hidden">{said}</p>
    </div>
  );
}
