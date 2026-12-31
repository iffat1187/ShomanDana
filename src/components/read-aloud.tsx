"use client";
import { Square, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";

/** Reads Bangla with a voice already on the device. Says so when there is none. */
export function ReadAloud({ text }: { text: string }) {
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState(false);
  useEffect(() => { window.speechSynthesis?.getVoices(); return () => window.speechSynthesis?.cancel(); }, []);
  const play = () => {
    const voice = window.speechSynthesis?.getVoices().find((v) => v.lang.toLowerCase().startsWith("bn"));
    if (!voice) { setProblem(true); return; }
    const said = new SpeechSynthesisUtterance(text);
    said.voice = voice; said.lang = voice.lang; said.rate = 0.9;
    said.onend = said.onerror = () => setOn(false);
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(said); setOn(true);
  };
  return (
    <div className="grid gap-2">
      <button type="button" className="btn btn-line btn-small justify-self-start" onClick={() => { if (on) { window.speechSynthesis.cancel(); setOn(false); } else play(); }}>
        {on ? <Square aria-hidden className="size-4" /> : <Volume2 aria-hidden className="size-5" />}{on ? "থামান" : "শুনুন"}
      </button>
      <p role="status" className="text-[.93rem] text-soft empty:hidden">{problem && "এই যন্ত্রে বাংলা কণ্ঠ নেই, তাই শোনানো গেল না। লেখাটি নিচে আছে।"}</p>
    </div>
  );
}
