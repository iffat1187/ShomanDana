import { expect, it } from "vitest";
import rows from "@/app/map/institutions.bd.json";
import { validPoint } from "@/domain/place";

it("lists 20 real places once each, inside Bangladesh, with a source for every position", () => {
  const count = (f: (r: (typeof rows)[number]) => unknown) => rows.filter(f).length;
  expect([rows.length, count((r) => r.educationBn), count((r) => r.careBn), count((r) => r.educationBn && r.careBn), count((r) => r.cdc)]).toEqual([20, 5, 18, 3, 14]);
  expect(new Set(rows.map((r) => r.id)).size).toBe(20);
  expect(new Set(rows.map((r) => `${r.lat},${r.lng}`)).size).toBe(20);
  expect(new Set(rows.map((r) => r.division)).size).toBe(8);
  for (const r of rows) {
    expect(validPoint(r) && r.lat > 20.5 && r.lat < 26.7 && r.lng > 88 && r.lng < 92.7, r.id).toBe(true);
    expect(r.site).toMatch(/^(map|dghs):\w+$/);
    expect(r.cdc || r.sources?.length, r.id).toBeTruthy();
    for (const s of r.sources ?? []) expect(s).toMatch(/^https:\/\//);
  }
});
