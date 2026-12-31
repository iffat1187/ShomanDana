import { describe, expect, it } from "vitest";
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
