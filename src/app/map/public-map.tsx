"use client";
import { ExternalLink, GraduationCap, HeartPulse, List, MapPin, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BranchMap } from "@/components/branch-map";
import { toBangla } from "@/domain/format";

export type PublicInstitution = {
  id: string; nameBn: string; nameEn: string; division: string; addressBn: string; lat: number; lng: number;
  /** Where the position came from, as "map:…" or "dghs:…". */
  site: string; educationBn?: string; careBn?: string;
  /** A hospital with a child development centre. */
  cdc?: boolean; sources?: string[];
};
type Filter = "all" | "education" | "care";

const CDC_SOURCE = "https://www.bpfbd.org/child-development-center/";
const DIVISIONS: Record<string, string> = {
  Dhaka: "ঢাকা", Chattogram: "চট্টগ্রাম", Rajshahi: "রাজশাহী", Khulna: "খুলনা", Barishal: "বরিশাল", Sylhet: "সিলেট", Rangpur: "রংপুর", Mymensingh: "ময়মনসিংহ",
};
const FILTERS: [Filter, string][] = [["all", "সব"], ["education", "শিক্ষা"], ["care", "চিকিৎসা ও পুনর্বাসন"]];
const inFilter = (i: PublicInstitution, f: Filter) => f === "all" || Boolean(f === "education" ? i.educationBn : i.careBn);

function coordinateSource(site: string): string | null {
  const [provider, value] = site.split(":");
  if (!value) return null;
  if (provider === "map") return `https://mapcarta.com/${value}`;
  if (provider === "dghs") return `https://hrm.dghs.gov.bd/public/facility-registry/facilities/${value}/profile?tab=detailed-information`;
  return null;
}

function Out({ href, children, className = "link" }: { href: string; children: React.ReactNode; className?: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}<span className="sr-only"> (নতুন ট্যাবে খুলবে)</span></a>;
}

export function PublicMap({ institutions }: { institutions: PublicInstitution[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [picked, setPicked] = useState<string | null>(null);
  const card = useRef<HTMLElement>(null);
  const from = useRef<HTMLElement | null>(null);
  const shown = institutions.filter((i) => inFilter(i, filter));
  const chosen = shown.find((i) => i.id === picked) ?? null;

  const pick = (id: string) => { from.current = document.activeElement as HTMLElement | null; setPicked(id); };
  const close = () => { setPicked(null); if (from.current?.isConnected) from.current.focus(); };
  const change = (next: Filter) => {
    setFilter(next);
    if (chosen && !inFilter(chosen, next)) setPicked(null);
  };
  // The card opens away from the pin, so keyboard and screen-reader users are taken to it.
  useEffect(() => { if (picked) card.current?.focus({ preventScroll: true }); }, [picked]);

  return (
    <div className="grid gap-4" onKeyDown={(e) => { if (e.key === "Escape" && chosen) close(); }}>
      <div role="group" aria-label="সেবার ধরন" className="flex flex-wrap gap-2">
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter === id} className={`btn ${filter === id ? "btn-main" : "btn-line"}`} onClick={() => change(id)}>
            {label} {toBangla(institutions.filter((i) => inFilter(i, id)).length)}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">{toBangla(shown.length)}টি প্রতিষ্ঠান দেখানো হচ্ছে</p>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <BranchMap label="বাংলাদেশের শিক্ষা ও চিকিৎসাসেবার মানচিত্র" className="h-[65dvh] min-h-[350px]" selected={chosen?.id ?? null} onSelect={pick}
          places={shown.map((i) => ({ id: i.id, title: i.nameBn, note: i.addressBn, point: { lat: i.lat, lng: i.lng, demo: false } }))} />
        {chosen ? (
          <section ref={card} tabIndex={-1} aria-labelledby="picked-name" className="card grid content-start gap-3 !border-2 !border-teal max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:max-h-[62dvh] max-lg:overflow-y-auto max-lg:!rounded-b-none max-lg:shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div><h2 id="picked-name" className="text-[1.25rem]">{chosen.nameBn}</h2><p lang="en" className="text-soft">{chosen.nameEn}</p></div>
              <button type="button" className="btn btn-line btn-small shrink-0" onClick={close}><X aria-hidden className="size-4" />বন্ধ করুন</button>
            </div>
            <p className="flex gap-2"><MapPin aria-hidden className="mt-1 size-5 shrink-0 text-teal" /><span>{chosen.addressBn}<br /><span className="text-soft">{DIVISIONS[chosen.division] ?? chosen.division} বিভাগ</span></span></p>
            {chosen.educationBn && <div><h3 className="flex items-center gap-2"><GraduationCap aria-hidden className="size-5 text-teal" />শিক্ষা</h3><p>{chosen.educationBn}</p></div>}
            {chosen.careBn && <div><h3 className="flex items-center gap-2"><HeartPulse aria-hidden className="size-5 text-teal" />চিকিৎসা ও পুনর্বাসন</h3><p>{chosen.cdc ? "শিশু বিকাশ কেন্দ্র" : chosen.careBn}</p></div>}
            {chosen.cdc && <p className="rounded-xl bg-sand p-3">হাসপাতালের অবস্থান দেখানো হয়েছে। শিশু বিকাশ কেন্দ্রের বর্তমান সেবা, কক্ষ ও সময় আগে নিশ্চিত করুন।</p>}
            <Out href={`https://www.google.com/maps/search/?api=1&query=${chosen.lat}%2C${chosen.lng}`} className="btn btn-main"><ExternalLink aria-hidden className="size-4" />ম্যাপে খুলুন</Out>
            <Sources row={chosen} />
          </section>
        ) : <p className="card text-soft max-lg:hidden">মানচিত্রের একটি চিহ্ন বা নিচের তালিকার একটি নাম বেছে নিন। বিস্তারিত এখানে দেখা যাবে।</p>}
      </div>
      <details className="card">
        <summary className="flex items-center gap-2 font-semibold"><List aria-hidden className="size-5" />তালিকা দেখুন</summary>
        <ul aria-label="প্রতিষ্ঠানের তালিকা" className="mt-3 grid gap-2 md:grid-cols-2">
          {shown.map((i) => (
            <li key={i.id}>
              <button type="button" aria-pressed={i.id === chosen?.id} className={`w-full rounded-xl border-[1.5px] p-3 text-start hover:bg-mint ${i.id === chosen?.id ? "border-teal bg-mint" : "border-line"}`} onClick={() => pick(i.id)}>
                <strong className="block">{i.nameBn}</strong>
                <span className="block text-soft">{i.addressBn}</span>
                <span className="block text-[.93rem]">{[i.educationBn && "শিক্ষা", i.careBn && "চিকিৎসা ও পুনর্বাসন"].filter(Boolean).join(", ")}</span>
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function Sources({ row }: { row: PublicInstitution }) {
  const services = [...(row.cdc ? [CDC_SOURCE] : []), ...(row.sources ?? [])], point = coordinateSource(row.site);
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-2">
      {services.map((href, n) => <Out key={href} href={href}>সেবার তথ্য{services.length > 1 && ` ${toBangla(n + 1)}`}</Out>)}
      {point && <Out href={point}>পিনের উৎস</Out>}
    </p>
  );
}
