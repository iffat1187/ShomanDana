"use client";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker } from "leaflet";
import { Map as MapIcon, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { validPoint, type PlacePoint } from "@/domain/place";
import { readTab, writeTab } from "./tab";

/** A published place. Nothing about a child, a scribe or the person looking belongs here. */
export type MapPlace = { id: string; point: PlacePoint; title: string; note: string; centre?: boolean };

const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const CREDIT = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';
const PIN = '<svg viewBox="0 0 32 42" aria-hidden="true"><path d="M16 1C7.7 1 1 7.7 1 16c0 11 15 25 15 25s15-14 15-25C31 7.7 24.3 1 16 1z"/><circle cx="16" cy="16" r="6"/></svg>';

/**
 * One map for every page. It draws only the places it is given and fits itself
 * to them, never to the person. The list beside it always works without it.
 */
export function BranchMap({ places, selected, onSelect, label, className = "h-[22rem]" }: {
  places: MapPlace[]; selected?: string | null; onSelect?: (id: string) => void; label: string; className?: string;
}) {
  const [on, setOn] = useState(false);
  const [trouble, setTrouble] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const pins = useRef(new Map<string, Marker>());
  const choose = useRef(onSelect);
  const chosen = useRef(selected);
  useEffect(() => { choose.current = onSelect; chosen.current = selected; });
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (readTab<boolean>("map")) setOn(true); }, []);

  const shown = places.filter((p) => validPoint(p.point));
  const key = JSON.stringify(shown);

  useEffect(() => {
    if (!on || !box.current) return;
    let live = true, size: ResizeObserver | undefined;
    const el = box.current, kept = pins.current;
    void import("leaflet").then(({ default: L }) => {
      if (!live) return;
      // One finger scrolls the page. Two fingers or the buttons move the map.
      const touch = matchMedia("(pointer: coarse)").matches;
      const m = map.current = L.map(el, { scrollWheelZoom: false, dragging: !touch, zoomControl: false, center: [23.86, 90.27], zoom: 12, maxZoom: 17 });
      L.control.zoom({ zoomInTitle: "কাছে আনুন", zoomOutTitle: "দূরে নিন" }).addTo(m);
      let loaded = 0, failed = 0;
      L.tileLayer(TILES, { attribution: CREDIT, maxZoom: 19, referrerPolicy: "strict-origin-when-cross-origin" })
        .on("tileload", () => { loaded++; setTrouble(""); })
        .on("tileerror", () => { failed++; if (!loaded && failed > 1) setTrouble("মানচিত্রের ছবি আসছে না। চিহ্ন ও তালিকা ঠিক আছে।"); })
        .addTo(m);
      const list = JSON.parse(key) as MapPlace[];
      for (const p of list) {
        const pin = L.marker([p.point.lat, p.point.lng], {
          keyboard: true, title: p.title, zIndexOffset: p.centre ? -100 : 0,
          icon: L.divIcon({ className: `pin ${p.centre ? "pin-centre" : ""}`, html: PIN, iconSize: [36, 46], iconAnchor: [18, 45] }),
        }).addTo(m);
        const node = pin.getElement()!;
        node.setAttribute("aria-label", `${p.title}। ${p.note}`);
        if (p.centre || !choose.current) node.setAttribute("role", "img");
        else {
          node.setAttribute("aria-pressed", String(chosen.current === p.id));
          pin.on("click", () => choose.current?.(p.id));
          pin.on("keydown", (e) => { const k = (e as unknown as { originalEvent: KeyboardEvent }).originalEvent; if (k.key === " " || k.key === "Enter") { k.preventDefault(); choose.current?.(p.id); } });
        }
        if (chosen.current === p.id) { node.classList.add("pin-on"); pin.setZIndexOffset(1000); }
        kept.set(p.id, pin);
      }
      const fit = () => {
        if (!el.clientWidth) return;
        m.invalidateSize({ animate: false });
        if (list.length) m.fitBounds(L.latLngBounds(list.map((p) => [p.point.lat, p.point.lng])), { padding: [45, 45], maxZoom: 14, animate: false });
      };
      // The map may start on a hidden tab, so it is sized again when it appears.
      let width = 0;
      size = new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; fit(); } });
      size.observe(el);
    }).catch(() => { if (live) setTrouble("মানচিত্র খোলা যায়নি। নিচের তালিকা ব্যবহার করুন।"); });
    return () => { live = false; size?.disconnect(); kept.clear(); map.current?.remove(); map.current = null; };
  }, [on, key]);

  useEffect(() => {
    for (const [id, pin] of pins.current) {
      const node = pin.getElement();
      node?.classList.toggle("pin-on", id === selected);
      if (node?.hasAttribute("aria-pressed")) node.setAttribute("aria-pressed", String(id === selected));
      pin.setZIndexOffset(id === selected ? 1000 : 0);
    }
  }, [selected, key, on]);

  const show = (value: boolean) => { setOn(value); setTrouble(""); writeTab("map", value); };
  if (!on) return (
    <div className="grid content-center gap-3 rounded-[14px] border border-line bg-mint p-5">
      <p>মানচিত্রের ছবি আসে OpenStreetMap-এর সার্ভার থেকে। দেখালে তারা জানতে পারে কোন এলাকা দেখা হচ্ছে। আপনার অবস্থান পাঠানো হয় না।</p>
      <button type="button" className="btn btn-main justify-self-start" onClick={() => show(true)}><MapIcon aria-hidden className="size-5" />মানচিত্র দেখান</button>
    </div>
  );
  return (
    <div className="grid gap-2">
      <section aria-label={label} className="isolate overflow-hidden rounded-[14px] border border-line"><div ref={box} className={`map ${className}`} /></section>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[.93rem]">
        <p className="text-soft">{shown.some((p) => p.point.demo) ? "চিহ্নগুলো ডেমোর জন্য বানানো। ওই ঠিকানায় কিছু নেই।" : ""}</p>
        <button type="button" className="link flex items-center gap-1" onClick={() => show(false)}><X aria-hidden className="size-4" />মানচিত্র বন্ধ করুন</button>
      </div>
      <p role="status" className="font-semibold empty:hidden">{trouble}</p>
    </div>
  );
}
