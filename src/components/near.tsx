"use client";
import { LocateFixed, Radio, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toBangla } from "@/domain/format";
import { AREAS, keysOf, type Area } from "@/domain/options";
import { AREA_MIDDLES, LOOSE_METRES, RADII, type Origin } from "@/domain/place";
import type { CentrePoint } from "@/server/places";
import { SelectField } from "./fields";
import { readTab, writeTab } from "./tab";
import { Notice } from "./ui";

/**
 * Where distances are measured from. A chosen exam centre or area is remembered
 * in this tab. The person's own position lives only in this component's memory:
 * it is never stored, logged, put in an address or sent to our server.
 */
type Fix = { lat: number; lng: number; accuracy: number };
type Gps = { mode: "off" | "asking" | "once" | "live"; fix: Fix | null; said: string };
const OFF: Gps = { mode: "off", fix: null, said: "" };
const OTHER = "কেন্দ্র বা এলাকা বেছে নিয়েও দূরত্ব দেখা যায়।";
const PROBLEMS: Record<number, string> = {
  1: `অবস্থানের অনুমতি পাওয়া যায়নি। ${OTHER}`, 2: `এই যন্ত্র এখন অবস্থান জানাতে পারছে না। ${OTHER}`, 3: `অবস্থান পেতে বেশি সময় লাগছে। আবার চেষ্টা করুন, অথবা ${OTHER}`,
};

export type Where = {
  origin: Origin | null; from: string; radius: number | null; place: string; gps: Gps;
  choose: (place: string) => void; setRadius: (r: number | null) => void; ask: (live: boolean) => void; stop: (said?: string) => void;
};

export function useWhere(centres: CentrePoint[]): Where {
  const [place, setPlace] = useState("");
  const [radius, setR] = useState<number | null>(null);
  const [gps, setGps] = useState<Gps>(OFF);
  // Every start and stop raises the number, so a late answer from an older ask is dropped.
  const turn = useRef(0);
  const watch = useRef<number | null>(null);

  const release = useCallback(() => {
    turn.current++;
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
  }, []);
  const stop = useCallback((said = "") => { release(); setGps({ ...OFF, said }); }, [release]);

  useEffect(() => {
    const kept = readTab<{ place: string; radius: number | null }>("near");
    // Read after the first paint, because the server does not know this tab's notes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (kept) { setPlace(kept.place); setR(kept.radius); }
    const hidden = () => { if (document.hidden && watch.current !== null) stop("পেজ আড়ালে যাওয়ায় অবস্থান নেওয়া বন্ধ হয়েছে।"); };
    const gone = () => stop();
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", gone);
    window.addEventListener("sd-tab", gone);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", gone);
      window.removeEventListener("sd-tab", gone);
      release();
    };
  }, [release, stop]);

  const ask = (live: boolean) => {
    if (!("geolocation" in navigator)) { stop(`এই ব্রাউজারে অবস্থান নেওয়া যায় না। ${OTHER}`); return; }
    release();
    const mine = turn.current;
    setPlace("");
    writeTab("near", { place: "", radius });
    setGps((g) => ({ mode: "asking", fix: g.fix, said: "" }));
    const got = (p: GeolocationPosition) => {
      if (turn.current !== mine) return;
      setGps({ mode: live ? "live" : "once", said: "", fix: { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy } });
    };
    const failed = (e: GeolocationPositionError) => { if (turn.current === mine) stop(PROBLEMS[e.code] ?? PROBLEMS[2]); };
    const options = { enableHighAccuracy: false, timeout: 15_000, maximumAge: 0 };
    if (live) watch.current = navigator.geolocation.watchPosition(got, failed, options);
    else navigator.geolocation.getCurrentPosition(got, failed, options);
  };

  const [type, code] = place.split(":");
  const centre = type === "centre" ? centres.find((c) => c.code === code) : undefined;
  const middle = type === "area" ? AREA_MIDDLES[code as Area] : undefined;
  const origin: Origin | null = gps.fix ? { lat: gps.fix.lat, lng: gps.fix.lng, loose: gps.fix.accuracy > LOOSE_METRES }
    : centre ? { lat: centre.lat, lng: centre.lng, loose: false } : middle ? { ...middle, loose: true } : null;
  const from = gps.fix ? "আপনার এখনকার অবস্থান" : centre ? centre.name : middle ? `${AREAS[code as Area]} এলাকার আনুমানিক মাঝখান` : "";
  return {
    origin, from, radius: origin ? radius : null, place, gps, ask, stop,
    choose: (next) => { stop(); setPlace(next); writeTab("near", { place: next, radius }); },
    setRadius: (r) => { setR(r); writeTab("near", { place, radius: r }); },
  };
}

export function WherePicker({ where: w, centres }: { where: Where; centres: CentrePoint[] }) {
  const [explain, setExplain] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const { gps } = w;
  return (
    <fieldset className="card grid gap-4">
      <legend className="sr-only">কোথা থেকে দূরত্ব মাপা হবে</legend>
      <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_auto]">
        <div><label className="label" htmlFor="near">পরীক্ষাকেন্দ্র বা এলাকা</label>
          <select id="near" className="input" value={w.place} onChange={(e) => { setExplain(false); w.choose(e.target.value); }}>
            <option value="">বেছে নেওয়া হয়নি</option>
            <optgroup label="পরীক্ষাকেন্দ্র">{centres.map((c) => <option key={c.code} value={`centre:${c.code}`}>{c.name}</option>)}</optgroup>
            <optgroup label="এলাকা, আনুমানিক">{keysOf(AREAS).map((a) => <option key={a} value={`area:${a}`}>{AREAS[a]}</option>)}</optgroup>
          </select>
        </div>
        <SelectField label="কত দূরের মধ্যে" name="radius" empty="সব দূরত্ব" options={Object.fromEntries(RADII.map((r) => [r, `${toBangla(r)} কিমি`]))}
          disabled={!w.origin} value={w.radius ?? ""} onChange={(e) => w.setRadius(e.target.value ? Number(e.target.value) : null)} />
        {(gps.mode === "off" || gps.mode === "once") && !explain && <button ref={button} type="button" className="btn btn-line" onClick={() => setExplain(true)}><LocateFixed aria-hidden className="size-5" />আমার কাছাকাছি</button>}
      </div>
      {explain && (
        <Notice tone="warn" title="অবস্থান নেওয়ার আগে">
          <p>আপনার ব্রাউজার অনুমতি চাইবে। অবস্থান শুধু এই পেজে দূরত্ব মাপতে লাগে। আমরা এটি জমা রাখি না, কোথাও পাঠাই না, মানচিত্রেও দেখাই না।</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" autoFocus className="btn btn-main" onClick={() => { setExplain(false); w.ask(false); }}><LocateFixed aria-hidden className="size-5" />একবার অবস্থান নিন</button>
            <button type="button" className="btn btn-line" onClick={() => { setExplain(false); w.ask(true); }}><Radio aria-hidden className="size-5" />অবস্থান হালনাগাদ রাখুন</button>
            <button type="button" className="btn btn-line" onClick={() => { setExplain(false); requestAnimationFrame(() => button.current?.focus()); }}>বাতিল</button>
          </div>
        </Notice>
      )}
      {gps.mode !== "off" && !explain && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-mint p-3">
          <p className="me-auto font-semibold">{gps.mode === "asking" ? "অবস্থানের অপেক্ষা" : gps.mode === "live" ? "অবস্থান হালনাগাদ হচ্ছে" : "একবার নেওয়া অবস্থান ব্যবহার হচ্ছে"}</p>
          <button type="button" className="btn btn-line btn-small" onClick={() => w.stop("অবস্থান মুছে ফেলা হয়েছে।")}><Square aria-hidden className="size-4" />{gps.mode === "asking" ? "বাতিল" : "থামান ও মুছুন"}</button>
        </div>
      )}
      <div role="status" className="text-soft empty:hidden">
        {gps.said && <p className="font-semibold text-ink">{gps.said}</p>}
        {w.origin && <p>দূরত্ব মাপা হচ্ছে <strong className="text-ink">{w.from}</strong> থেকে, সরলরেখায়। রাস্তার দূরত্ব বা সময় এর চেয়ে বেশি হবে।</p>}
        {gps.fix && gps.fix.accuracy > LOOSE_METRES && <p className="font-semibold text-ink">আপনার যন্ত্রের অবস্থান মোটামুটি, প্রায় {toBangla(Math.max(1, Math.round(gps.fix.accuracy / 1000)))} কিমি এদিক-ওদিক হতে পারে।</p>}
      </div>
    </fieldset>
  );
}
