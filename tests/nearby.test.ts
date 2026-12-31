import { beforeEach, describe, expect, it } from "vitest";
import { DAY, addDays, dhakaDay } from "@/domain/format";
import { AREAS } from "@/domain/options";
import { NO_FILTER, byDistance, directionsUrl, distanceKm, filterBranches, programmeState, showDistance, validPoint } from "@/domain/place";
import { getService } from "@/server/catalogue";
import type { Db } from "@/server/db";
import { listBranches, listCentrePoints, matchSchools, scribeSchools } from "@/server/places";
import { sendRequest } from "@/server/requests";
import { seedIfEmpty } from "@/server/seed";
import { addNearbySamples } from "@/server/seed-nearby";
import { T0, actor, freshDb, sendInput, serviceId } from "./helpers";

const DAY10 = addDays(dhakaDay(T0), 10);
const NEED = { examOn: DAY10, language: "bn", level: "ssc" } as const;
const area = (a: keyof typeof AREAS) => AREAS[a];
let db: Db;
beforeEach(async () => { db = await freshDb(); });
const schools = async (need: Parameters<typeof matchSchools>[2] = NEED) => matchSchools(db, await scribeSchools(db, T0), need);

describe("distance", () => {
  const savar = { lat: 23.858, lng: 90.267 };
  it("measures a straight line and rounds honestly", () => {
    expect(distanceKm(savar, savar)).toBe(0);
    expect(distanceKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.19, 1);
    expect(distanceKm({ lat: 0, lng: 179.5 }, { lat: 0, lng: -179.5 })).toBeCloseTo(111.19, 1);
    expect(showDistance(0.2)).toBe("প্রায় ১ কিমি বা কম");
    expect(showDistance(2.44)).toBe("প্রায় ২.৪ কিমি");
    expect(showDistance(2.44, true)).toBe("প্রায় ২ কিমি");
    expect([validPoint({ lat: 91, lng: 0 }), validPoint({ lat: 0, lng: 181 }), validPoint({ lat: NaN, lng: 0 }), validPoint({ lat: -90, lng: 180 })]).toEqual([false, false, false, true]);
  });
  it("sorts by distance, keeps the radius, and never counts an unknown place as zero", () => {
    const at = (id: string, lat: number | null) => ({ id, point: lat === null ? null : { lat, lng: 90.267 } });
    const items = [at("far", 23.95), at("none", null), at("near", 23.86)], origin = { ...savar, loose: false };
    expect(byDistance(items, origin, null).near.map((n) => n.item.id)).toEqual(["near", "far"]);
    const five = byDistance(items, origin, 5);
    expect([five.near.map((n) => n.item.id), five.unlocated.map((i) => i.id)]).toEqual([["near"], ["none"]]);
    expect(byDistance(items, null, null).near.map((n) => [n.item.id, n.km])).toEqual([["far", null], ["near", null]]);
  });
  it("gives directions to a real place only", () => {
    expect(directionsUrl({ ...savar, demo: true })).toBeNull();
    expect(directionsUrl({ lat: 95, lng: 0, demo: false })).toBeNull();
    expect(directionsUrl({ ...savar, demo: false })).toBe("https://www.google.com/maps/dir/?api=1&destination=23.858,90.267");
  });
});

describe("places in the database", () => {
  it("refuses half a point, an impossible one, and a public place without a source", async () => {
    for (const change of ["lng = null", "lat = 91", "lng = -181", "lat = 'NaN'", "location_source = null"]) {
      await expect(db.query(`update branches set ${change} where code = 'A'`)).rejects.toThrow();
    }
    await db.query("update branches set location_public = false where code = 'A'");
    expect((await listBranches(db, T0)).filter((b) => b.point).length).toBe(3);
  });
  it("adds places to a version 7 database and keeps what a family saved", async () => {
    await db.query("update branches set location_public = false, lat = null, lng = null");
    await db.query("update demo_state set version = 7");
    const count = async () => (await db.query("select (select count(*) from cases) as c, (select count(*) from saved_services) as s"))[0];
    const before = await count();
    await db.query("update services set title = 'বদলানো' where code = 'A1'");
    expect(await seedIfEmpty(db, T0)).toBe(true);
    expect(await count()).toEqual(before);
    expect((await listBranches(db, T0)).every((b) => b.point?.demo)).toBe(true);
    expect((await getService(db, await serviceId(db, "A1")))!.title).toBe("বদলানো");
    expect(await seedIfEmpty(db, T0)).toBe(false);
  });
  it("never puts a location on a child, family or scribe", async () => {
    const columns = await db.query<{ t: string }>("select distinct table_name as t from information_schema.columns where table_schema = 'public' and column_name in ('lat','lng') order by 1");
    expect(columns.map((c) => c.t)).toEqual(["branches", "centres"]);
    expect((await listCentrePoints(db)).map((c) => c.code)).toEqual(["M", "N", "S"]);
  });
});

describe("scribes at several schools", () => {
  beforeEach(() => addNearbySamples(db, T0));
  it("returns every school with its own scribes and link, and leaves out expired ones", async () => {
    const found = await schools();
    expect(found.map((s) => s.org).sort()).toEqual(["স্কুল খ (কাল্পনিক)", "স্কুল ঙ (কাল্পনিক)", "স্কুল চ (কাল্পনিক)", "স্কুল জ (কাল্পনিক)"].sort());
    expect(new Set(found.map((s) => s.serviceId)).size).toBe(4);
    const e = found.find((s) => s.org.includes("ঙ"))!;
    expect(e.serviceId).toBe(await serviceId(db, "E1"));
    expect(e.found.filter((f) => !f.reasons.length).map((f) => f.scribe.code)).toEqual(["শ্রু-১১"]);
    // The near school with nobody free comes last, whatever the distance.
    expect(found.at(-1)).toMatchObject({ free: 0, org: "স্কুল চ (কাল্পনিক)" });
    const english = await schools({ ...NEED, language: "en" });
    expect(english).toEqual([]);
    await db.query("update services set languages = '{bn,en}' where code = 'E1'");
    expect((await schools({ ...NEED, language: "en" })).map((s) => s.found.filter((f) => !f.reasons.length).length)).toEqual([1]);
  });
  it("tells the public nothing about other days", async () => {
    await db.query("update scribes set busy_on = array[$1::date] where code = 'শ্রু-১১'", [addDays(DAY10, 3)]);
    const text = JSON.stringify(await schools());
    expect(text).not.toMatch(/takenOn|busy|promised|active/);
    expect(text).not.toContain(addDays(DAY10, 3));
  });
  it("refuses a scribe from another school and one who became busy", async () => {
    const family = await actor(db, "family2"), found = await schools();
    const code = (c: string) => found.flatMap((s) => s.found).find((f) => f.scribe.code === c)!.scribe.id;
    const need = { age: 15, area: "savar", needs: [], budget: null, period: "month", ...NEED } as const;
    const before = await db.query("select id from referrals");
    const send = async (to: string, scribeId: string, extra = {}) => sendRequest(db, family, await sendInput(db, to, { scribeId, need: { ...need, needs: [] }, ...extra }, "scribe"), T0);
    await expect(send("B2", code("শ্রু-১১"))).rejects.toMatchObject({ status: 404 });
    await expect(send("E1", code("শ্রু-১১"), { consent: false })).rejects.toMatchObject({ status: 422 });
    await db.query("update scribes set busy_on = array[$1::date] where code = 'শ্রু-১১'", [DAY10]);
    await expect(send("E1", code("শ্রু-১১"))).rejects.toMatchObject({ status: 409 });
    expect(await db.query("select id from referrals")).toEqual(before);
    await db.query("update scribes set busy_on = '{}' where code = 'শ্রু-১১'");
    await send("E1", code("শ্রু-১১"));
    expect((await db.query("select id from referrals")).length).toBe(before.length + 1);
  });
});

describe("institutions", () => {
  beforeEach(() => addNearbySamples(db, T0));
  it("keeps two programmes in one branch and filters each programme on its own", async () => {
    const all = await listBranches(db, T0);
    expect(all.length).toBe(8);
    const f = all.find((b) => b.org.includes("স্কুল চ"))!;
    expect(f.programmes.map((p) => p.kind).sort()).toEqual(["education", "scribe"]);
    const search = (change: Partial<typeof NO_FILTER>) => filterBranches(all, { ...NO_FILTER, ...change }, area);
    // School F teaches in sign language for 300 taka and has a free scribe desk, but no free sign class.
    expect(search({ need: "sign" }).map((b) => b.id)).toEqual([f.id]);
    expect(search({ need: "sign", fee: "free" })).toEqual([]);
    expect(search({ need: "sign", kind: "scribe" })).toEqual([]);
    expect(search({ text: " ধামরাই " }).map((b) => b.org)).toEqual(["স্কুল জ (কাল্পনিক)"]);
    expect(search({ fee: "unknown" }).every((b) => b.matching.every((p) => p.feeBdt === null))).toBe(true);
  });
  it("names the state of each programme", async () => {
    const get = async (code: string) => (await getService(db, await serviceId(db, code)))!;
    const a = await get("A1");
    expect(programmeState(a, T0)).toBe("open");
    expect(programmeState(await get("A2"), T0)).toBe("stale");
    expect(programmeState(await get("C2"), T0)).toBe("waitlist");
    expect(programmeState(await get("G1"), T0)).toBe("expired");
    expect(programmeState({ ...a, capacity: "closed" }, T0)).toBe("full");
    expect(programmeState({ ...a, capacity: "unknown" }, T0)).toBe("unknown");
    expect(programmeState({ ...a, check: { ...a.check!, status: "pending" } }, T0)).toBe("waiting");
    expect(programmeState({ ...a, identityState: "suspended" }, T0)).toBe("stopped");
    expect(programmeState(a, new Date(T0.getTime() + 31 * DAY))).toBe("expired");
  });
});
