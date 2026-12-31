import { showDay, taka, toBangla } from "./format";
import { currentCapacity, type Match, type ServiceFacts } from "./match";
import { AREAS, CAPACITIES, LANGUAGES, NEEDS, PERIODS, keysOf, type Language } from "./options";

export const COMPARE_MAX = 3;

/** "yes" is confirmed, "no" is confirmed absent and "unknown" means nobody has said. */
export type Cell = { text: string; state?: "yes" | "no" | "unknown" };
export type CompareRow = { label: string; cells: Cell[] };
export type Compared = ServiceFacts & { entrance: string | null; route: string | null; toilet: string | null };

const known = (text: string | null): Cell => text ? { text } : { text: "জানা নেই, আগে জেনে নিন", state: "unknown" };

/** One set of rows for the wide table and for the phone view. */
export function compareRows(items: { service: Compared; result: Match["result"] }[], now: Date): CompareRow[] {
  const row = (label: string, cell: (s: Compared) => Cell): CompareRow => ({ label, cells: items.map((i) => cell(i.service)) });
  return [
    row("প্রতিষ্ঠান ও শাখা", (s) => ({ text: `${s.orgName}, ${s.branchLabel}` })),
    row("খরচ", (s) => s.feeBdt === null ? { text: "জানা নেই, বিনা মূল্যে ধরে নেবেন না", state: "unknown" } : { text: s.feeBdt === 0 ? "বিনা মূল্যে" : `${PERIODS[s.feePeriod]} ${taka(s.feeBdt)}` }),
    row("বয়স", (s) => ({ text: `${toBangla(s.minAge)} থেকে ${toBangla(s.maxAge)} বছর` })),
    ...keysOf(NEEDS).map((n) => row(NEEDS[n], (s) => s.supports.includes(n) ? { text: "আছে", state: "yes" } : s.missing.includes(n) ? { text: "নেই", state: "no" } : { text: "জানা নেই", state: "unknown" })),
    row("ভাষা", (s) => ({ text: s.languages.map((l) => LANGUAGES[l as Language] ?? l).join(", ") })),
    row("সময়", (s) => ({ text: s.schedule })),
    row("এলাকা", (s) => ({ text: AREAS[s.area] })),
    row("আসন", (s) => {
      const seat = currentCapacity(s, now);
      return { text: seat === "unknown" ? `জানা নেই, শেষ তথ্য ${showDay(s.capacityAt)}` : `${CAPACITIES[seat]}, ${showDay(s.capacityAt)}-এর তথ্য`, state: seat === "open" ? "yes" : seat === "unknown" ? "unknown" : "no" };
    }),
    row("শেষ যাচাই", (s) => s.check?.status === "verified" ? { text: `${showDay(s.check.checkedAt)}, মেয়াদ ${showDay(s.check.validUntil)} পর্যন্ত` } : { text: "যাচাই করা নেই", state: "no" }),
    row("ঢোকার পথ", (s) => known(s.entrance)),
    row("যাওয়ার রাস্তা", (s) => known(s.route)),
    row("শৌচাগার", (s) => known(s.toilet)),
  ];
}

export const differs = (row: CompareRow) => new Set(row.cells.map((c) => c.text)).size > 1;

/** A monthly fee and a one-time fee cannot be put side by side as numbers. */
export const mixedPeriods = (services: Pick<ServiceFacts, "feeBdt" | "feePeriod">[]) =>
  new Set(services.filter((s) => s.feeBdt).map((s) => s.feePeriod)).size > 1;
