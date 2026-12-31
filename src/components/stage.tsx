"use client";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toBangla } from "@/domain/format";

type Controls = { pause: (on: boolean) => void; restart: () => void; leave: () => void };
type Player = { mount: (el: HTMLElement, name: string, on: { progress: (part: number) => void; ready: (moves: boolean) => void }) => Controls };
// Served as plain files from /public/scene, so the 3D code never slows down the other pages.
const PLAYER = "/scene/play.js";

/** A 3D scene over a still picture. Where 3D cannot run, the picture stays. */
export function Stage({ name, label, controls }: { name: "doors" | "desk"; label: string; controls?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const play = useRef<Controls | null>(null);
  const [part, setPart] = useState<number | null>(null);
  const [moves, setMoves] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let gone = false;
    void (async () => {
      try {
        const [player] = await Promise.all([import(/* webpackIgnore: true */ /* turbopackIgnore: true */ PLAYER) as Promise<Player>, document.fonts.load('700 40px "Baloo Da 2"', "স্বাগতম")]);
        if (gone || !box.current) return;
        play.current = player.mount(box.current, name, { progress: (p) => setPart(p < 1 ? p : null), ready: setMoves });
      } catch { setPart(null); }
    })();
    return () => { gone = true; play.current?.leave(); play.current = null; };
  }, [name]);

  return (
    <div className="stage-box">
      <div ref={box} className={`stage stage-${name}`} role="img" aria-label={label} />
      {controls && part !== null && <p className="load">মানুষগুলো আসছেন, {toBangla(Math.round(part * 100))}%</p>}
      {controls && moves && (
        <div className="ctl">
          <button type="button" className="btn btn-small bg-card" onClick={() => { play.current?.pause(!paused); setPaused(!paused); }}>
            {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}{paused ? "চালান" : "থামান"}
          </button>
          <button type="button" className="btn btn-small bg-card" onClick={() => { play.current?.restart(); setPaused(false); }}><RotateCcw aria-hidden className="size-4" />আবার দেখুন</button>
        </div>
      )}
    </div>
  );
}
