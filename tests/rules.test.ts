import { describe, expect, it } from "vitest";
import { addDays, dhakaDay, fromDhakaInput, isDay, parseWhole, showDayTime, toBangla } from "@/domain/format";
import { startRate } from "@/domain/impact";
import { findScribes, highestScribeLevel, scribeBlocks, type ScribeFacts } from "@/domain/scribe";

describe("numbers and dates", () => {
  it("reads Bangla and English digits, and keeps zero", () => {
    expect(parseWhole("৫০০")).toBe(500);
    expect(parseWhole(" 0 ")).toBe(0);
    expect(parseWhole("-5")).toBeNull();
    expect(parseWhole("")).toBeNull();
    expect(parseWhole("১,২০,৫০০")).toBe(120500);
    expect(parseWhole("1,250")).toBe(1250);
    for (const bad of ["abc", "-৬২০", "5.50", ",", "১,,২", "1,2", "12345678"]) expect(parseWhole(bad)).toBeNull();
    expect(toBangla(450)).toBe("৪৫০");
  });
  it("uses the Dhaka calendar day", () => {
    expect(dhakaDay(new Date("2026-12-31T18:30:00Z"))).toBe("2027-01-01");
    expect(addDays("2027-02-27", 2)).toBe("2027-03-01");
    expect(showDayTime(new Date("2026-12-31T05:38:00Z"))).toBe("৩১ ডিসেম্বর, সকাল ১১:৩৮");
    expect(isDay("2027-02-30")).toBe(false);
    expect(fromDhakaInput("2027-01-05T10:00")?.toISOString()).toBe("2027-01-05T04:00:00.000Z");
    expect(fromDhakaInput("2027-02-30T10:00")).toBeNull();
  });
});

describe("scribe class limits, 2025 policy", () => {
  const scribe = (x: Partial<ScribeFacts>): ScribeFacts => ({ id: "x", code: "x", level: "8", languages: ["bn"], subjects: "", takenOn: [], active: true, ...x });
  const need = { examOn: "2027-01-11", language: "bn", level: "ssc" } as const;

  it("sets the highest class for each student", () => {
    expect((["6", "7", "8", "9", "ssc", "hsc"] as const).map(highestScribeLevel)).toEqual(["5", "6", "7", "8", "8", "10"]);
  });
  it("gives a reason for every scribe it rules out", () => {
    expect(scribeBlocks(scribe({}), need)).toEqual([]);
    expect(scribeBlocks(scribe({ level: "10" }), need)[0]).toContain("অষ্টম");
    expect(scribeBlocks(scribe({ languages: ["en"] }), need)).toHaveLength(1);
    expect(scribeBlocks(scribe({ takenOn: ["2027-01-11"] }), need)).toEqual(["সেদিন ব্যস্ত"]);
  });
  it("lists suitable scribes first and leaves out one who already refused", () => {
    const found = findScribes([scribe({ id: "a", level: "hsc" }), scribe({ id: "b", level: "7" }), scribe({ id: "c" }), scribe({ id: "d" })], need, ["d"]);
    expect(found.map((f) => f.scribe.id)).toEqual(["c", "b", "a"]);
  });
});

describe("30-day start rate (T20)", () => {
  const now = new Date("2027-03-01T00:00:00Z");
  const ago = (d: number) => new Date(now.getTime() - d * 86_400_000);
  it("needs mature cases first", () => {
    expect(startRate([{ openedAt: now, startedAt: now }], now).percent).toBeNull();
  });
  it("counts four timely starts in ten mature cases as 40%", () => {
    const cases = Array.from({ length: 10 }, (_, i) => ({ openedAt: ago(45), startedAt: i < 4 ? ago(30) : i === 4 ? ago(5) : null }));
    expect(startRate([...cases, { openedAt: now, startedAt: now }], now)).toEqual({ mature: 10, started: 4, percent: 40 });
  });
});
