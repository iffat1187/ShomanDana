import { describe, expect, it } from "vitest";
import { compareRows, differs, mixedPeriods } from "@/domain/compare";
import { gapCell, publishable } from "@/domain/gaps";
import { assess, costGap, costGapText, findServices, type Criteria, type ServiceFacts } from "@/domain/match";
import { T0 } from "./helpers";

const base: ServiceFacts = {
  id: "b", code: "B1", kind: "education", title: "স্কুল", summary: "", branchLabel: "", orgName: "", area: "savar", minAge: 6, maxAge: 10,
  supports: ["picture"], missing: [], languages: ["bn"], schedule: "", feeBdt: 450, feePeriod: "month", capacity: "open", capacityAt: T0, published: true,
  identityState: "verified", mandateState: "active", mandateUntil: "2027-06-01", check: { status: "verified", scope: "", checkedAt: T0, validUntil: "2027-06-01" },
};
const need: Criteria = { kind: "education", age: 8, area: "savar", needs: ["picture"], budget: 400, period: "month" };
const gap = (s: Partial<ServiceFacts>, c: Partial<Criteria> = {}) => costGap(assess({ ...base, ...s }, { ...need, ...c }, T0));

describe("H1 the missing amount", () => {
  it("is offered only when the fee alone is in the way", () => {
    expect(gap({})).toBe(50);
    expect(costGapText(50, "month")).toBe("প্রতি মাসে আরও ৫০ টাকা লাগবে");
    expect(costGapText(50, "once")).toBe("একবারে আরও ৫০ টাকা লাগবে");
    expect(gap({}, { budget: 450 })).toBe(0);
    expect(gap({}, { budget: null })).toBe(0);
    expect(gap({ feeBdt: null })).toBe(0);
    expect(gap({}, { period: "once" })).toBe(0);
    expect(gap({}, { needs: ["picture", "sign"] })).toBe(0);
    expect(gap({ missing: ["sign"] }, { needs: ["sign"] })).toBe(0);
    expect(gap({}, { age: 12 })).toBe(0);
    expect(gap({}, { age: null })).toBe(0);
    expect(gap({ capacity: "closed" })).toBe(0);
    expect(gap({ capacityAt: new Date(T0.getTime() - 8 * 86_400_000) })).toBe(0);
    expect(gap({ mandateUntil: "2026-12-01" })).toBe(0);
    expect(gap({ check: { ...base.check!, validUntil: "2026-12-01" } })).toBe(0);
  });
  it("never opens the school while the budget is short", () => {
    const [m] = findServices([base], need, T0);
    expect(m!.result.group).toBe("blocked");
  });
});

describe("H3 the comparison", () => {
  const facts = { ...base, entrance: null, route: "পাকা", toilet: null };
  const item = (s: Partial<ServiceFacts>) => { const service = { ...facts, ...s }; return { service, result: assess(service, need, T0) }; };
  it("keeps present, absent and unknown apart, and never calls an unknown price free", () => {
    const rows = compareRows([item({}), item({ feeBdt: null, supports: [], missing: ["picture"] })], T0);
    const row = (label: string) => rows.find((r) => r.label === label)!;
    expect(row("ছবি দিয়ে যোগাযোগ").cells.map((c) => c.state)).toEqual(["yes", "no"]);
    expect(row("ব্রেইল").cells.map((c) => c.state)).toEqual(["unknown", "unknown"]);
    expect(row("খরচ").cells[1]).toEqual({ text: "জানা নেই, বিনা মূল্যে ধরে নেবেন না", state: "unknown" });
    expect(row("ঢোকার পথ").cells[0]!.state).toBe("unknown");
    expect(differs(row("ব্রেইল"))).toBe(false);
    expect(differs(row("খরচ"))).toBe(true);
  });
  it("warns before a monthly fee stands beside a one-time fee", () => {
    expect(mixedPeriods([base, { ...base, feePeriod: "once" }])).toBe(true);
    expect(mixedPeriods([base, { ...base, feePeriod: "once", feeBdt: 0 }])).toBe(false);
  });
});

describe("H6 the area chart", () => {
  const g = (kind: string, cases: number, waiting: number) => ({ kind, area: "savar", cases, waiting });
  it("hides four, shows five, and keeps a measured zero apart from too little data", () => {
    const shown = publishable([g("education", 5, 0), g("therapy", 4, 4), g("materials", 3, 1)]);
    expect(shown.map((r) => r.kind)).toEqual(["education"]);
    expect(gapCell(shown, "savar", "education")).toEqual({ waiting: 0, cases: 5, percent: 0, level: 0 });
    expect(gapCell(shown, "savar", "therapy")).toBeNull();
    expect(gapCell(shown, "mirpur", "therapy")).toBeNull();
    expect(JSON.stringify(shown)).not.toContain("therapy");
    expect(publishable([])).toEqual([]);
  });
  it("holds back one more group when a subtraction from the total would reveal a small one", () => {
    expect(publishable([g("education", 7, 4), g("reentry", 5, 2), g("therapy", 1, 1)]).map((r) => r.kind)).toEqual(["education"]);
    expect(publishable([g("education", 7, 4), g("therapy", 1, 1)])).toEqual([]);
    expect(publishable([g("education", 7, 4), g("reentry", 5, 2)])).toHaveLength(2);
  });
  it("names three steps of the scale", () => {
    const level = (waiting: number) => gapCell([g("education", 9, waiting)], "savar", "education")!.level;
    expect([0, 3, 4, 6, 7, 9].map(level)).toEqual([0, 1, 2, 2, 3, 3]);
  });
});
