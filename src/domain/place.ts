import { dhakaDay, toBangla } from "./format";
import { currentCapacity, standingBlocks, type ServiceFacts } from "./match";
import type { Area, Kind, Need, Period } from "./options";

export type Point = { lat: number; lng: number };
/** A published place. Demo points are made up, so nobody may be sent there. */
export type PlacePoint = Point & { demo: boolean };

export const RADII = [2, 5, 10] as const;
/** Farther than this from the truth and a distance is shown only in whole kilometres. */
export const LOOSE_METRES = 500;

/** Rough middles of the areas, for people who do not share a location. Always labelled as an estimate. */
export const AREA_MIDDLES: Record<Area, Point> = {
  savar: { lat: 23.858, lng: 90.267 }, ashulia: { lat: 23.899, lng: 90.323 }, dhamrai: { lat: 23.917, lng: 90.215 }, mirpur: { lat: 23.807, lng: 90.367 },
};

export const validPoint = (p: Point) =>
  Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;

/** Straight-line distance (Haversine). It is not road distance or travel time. */
export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function showDistance(km: number, loose = false): string {
  if (km < 1) return "প্রায় ১ কিমি বা কম";
  return `প্রায় ${toBangla(loose || km >= 20 ? Math.round(km) : km.toFixed(1))} কিমি`;
}

/** Only a real, checked place gets a directions link. The person's own position is never part of it. */
export function directionsUrl(p: PlacePoint | null): string | null {
  return p && !p.demo && validPoint(p) ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}` : null;
}

export type Origin = Point & { loose: boolean };
export type Placed<T> = { item: T; km: number | null };
/** Items without a point stay in a list of their own. They are never treated as zero kilometres away. */
export function byDistance<T extends { point: Point | null }>(items: T[], origin: Origin | null, radius: number | null): { near: Placed<T>[]; unlocated: T[] } {
  const near = items.filter((i) => i.point).map((item) => ({ item, km: origin ? distanceKm(origin, item.point!) : null }));
  const inside = near.filter((n) => n.km === null || radius === null || n.km <= radius);
  // The sort is stable, so equal distances keep the order they came in.
  return { near: inside.sort((a, b) => (a.km ?? 0) - (b.km ?? 0)), unlocated: items.filter((i) => !i.point) };
}

// ---- Institutions ----

export const PROGRAMME_STATES = {
  open: "আসন আছে", waitlist: "অপেক্ষমাণ তালিকা", full: "আসন নেই", stale: "আসনের তথ্য পুরোনো", unknown: "আসনের তথ্য জানা নেই",
  waiting: "যাচাইয়ের অপেক্ষা", expired: "যাচাইয়ের মেয়াদ শেষ", stopped: "এখন বন্ধ",
} as const;
export type ProgrammeState = keyof typeof PROGRAMME_STATES;

/** One plain state per programme. Problems with the proof come before anything about seats. */
export function programmeState(s: ServiceFacts, now: Date): ProgrammeState {
  if (standingBlocks(s, now).length) {
    if (!s.published || [s.identityState, s.mandateState, s.check?.status].includes("suspended")) return "stopped";
    const today = dhakaDay(now);
    return s.mandateUntil < today || (s.check?.status === "verified" && s.check.validUntil < today) ? "expired" : "waiting";
  }
  const seats = currentCapacity(s, now);
  if (seats === "unknown") return s.capacity === "unknown" ? "unknown" : "stale";
  return seats === "closed" ? "full" : seats;
}

export type Programme = {
  id: string; kind: Kind; title: string; minAge: number; maxAge: number; supports: Need[]; feeBdt: number | null; feePeriod: Period;
  state: ProgrammeState; checkedAt: Date | null; capacityAt: Date;
};
export type BranchCard = {
  id: string; orgId: string; org: string; label: string; area: Area; point: PlacePoint | null;
  entrance: string | null; route: string | null; toilet: string | null; accessCheckedOn: string | null; programmes: Programme[];
};

export const FEE_FILTERS = { free: "বিনা মূল্যে", "500": "৫০০ টাকা পর্যন্ত", unknown: "খরচ জানা নেই" } as const;
export type FeeFilter = keyof typeof FEE_FILTERS;
export const STATE_FILTERS = { open: "আসন আছে", other: "এখন আসন নেই বা জানা নেই" } as const;
export type StateFilter = keyof typeof STATE_FILTERS;
export type PlaceFilter = { text: string; kind: Kind | ""; need: Need | ""; fee: FeeFilter | ""; state: StateFilter | "" };
export const NO_FILTER: PlaceFilter = { text: "", kind: "", need: "", fee: "", state: "" };

const feeFits = (p: Programme, f: FeeFilter) =>
  f === "unknown" ? p.feeBdt === null : p.feeBdt !== null && (f === "free" ? p.feeBdt === 0 : p.feeBdt <= 500);
/** Every filter has to hold for the same programme, never one filter each for two programmes. */
const programmeFits = (p: Programme, f: PlaceFilter) =>
  (!f.kind || p.kind === f.kind) && (!f.need || p.supports.includes(f.need)) && (!f.fee || feeFits(p, f.fee)) && (!f.state || (f.state === "open") === (p.state === "open"));

const plain = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

export type FoundBranch = BranchCard & { matching: Programme[] };
export function filterBranches(all: BranchCard[], f: PlaceFilter, areaName: (a: Area) => string): FoundBranch[] {
  const text = plain(f.text);
  return all
    .filter((b) => !text || plain(`${b.org} ${b.label} ${areaName(b.area)}`).includes(text))
    .map((b) => ({ ...b, matching: b.programmes.filter((p) => programmeFits(p, f)) }))
    .filter((b) => b.matching.length);
}
