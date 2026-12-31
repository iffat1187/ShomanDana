import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { suggest } from "@/domain/suggest";
import { listServices } from "@/server/catalogue";
import type { Db } from "@/server/db";
import * as family from "@/server/family";
import { resetDemo, seedIfEmpty } from "@/server/seed";
import type { Actor } from "@/server/sessions";
import { reviewEvidence, setCapacity } from "@/server/support";
import { listUpdates } from "@/server/updates";
import { T0, actor, freshDb, serviceId } from "./helpers";

let db: Db, f1: Actor, f2: Actor, rehab: Actor, verifier: Actor, c2: string;
const at = (minutes: number) => new Date(T0.getTime() + minutes * 60_000);
const denied = expect.objectContaining({ status: 404 });
beforeEach(async () => {
  db = await freshDb();
  [f1, f2, rehab, verifier] = await Promise.all(["family1", "family2", "rehab-c", "verifier"].map((u) => actor(db, u))) as [Actor, Actor, Actor, Actor];
  c2 = await serviceId(db, "C2");
});

describe("H2 kept search answers", () => {
  const mine = { band: "6-10", area: "savar", needs: ["picture" as const], goal: "education", budget: 500, period: "month" } as const;
  it("belong to one account and can be changed or erased", async () => {
    expect(await family.getPrefs(db, f1)).toBeNull();
    await family.savePrefs(db, f1, { ...mine, needs: [...mine.needs] }, T0);
    await family.savePrefs(db, f1, { ...mine, needs: [], budget: null }, at(1));
    expect(await family.getPrefs(db, f1)).toEqual({ ...mine, needs: [], budget: null });
    expect((await family.getPrefs(db, f2))!.band).toBe("15-17");
    await family.clearPrefs(db, f1);
    expect(await family.getPrefs(db, f1)).toBeNull();
    expect(await family.getPrefs(db, f2)).not.toBeNull();
    await expect(family.getPrefs(db, rehab)).rejects.toEqual(denied);
  });
  it("suggest at most three open services and still ask for the exact age", async () => {
    const all = await listServices(db);
    const found = suggest(all, { ...mine, needs: ["picture"] }, T0);
    expect(found.map((m) => m.service.code)).toEqual(["A1", "B1"]);
    expect(found.every((m) => m.result.group === "ask" && m.result.asks.some((a) => a.startsWith("বয়স")))).toBe(true);
    expect(suggest(all, { ...mine, needs: ["sign"], goal: "therapy" }, T0)).toEqual([]);
    expect(suggest(all, { ...mine, needs: [], band: "15-17" }, T0)).toEqual([]);
    expect(suggest(Array.from({ length: 5 }, () => all.find((s) => s.code === "A1")!), { ...mine, needs: [] }, T0)).toHaveLength(3);
  });
});

describe("H4 saved services and seat news", () => {
  const seats = (capacity: "open" | "closed" | "waitlist", minute: number) => setCapacity(db, rehab, c2, capacity, at(minute));
  const news = async (who: Actor) => (await listUpdates(db, who)).length;
  it("saving is private, repeatable and never signs up for news", async () => {
    await family.saveService(db, f1, c2, T0); await family.saveService(db, f1, c2, at(1));
    expect(await family.savedMap(db, f1)).toEqual({ [c2]: false });
    await expect(family.setAlert(db, f1, await serviceId(db, "A1"), true)).rejects.toEqual(denied);
    await expect(family.saveService(db, f1, randomUUID(), T0)).rejects.toEqual(denied);
    await expect(family.saveService(db, rehab, c2, T0)).rejects.toEqual(denied);
    await family.dropService(db, f1, c2);
    expect(await family.savedMap(db, f1)).toEqual({});
    expect((await family.savedMap(db, f2))[c2]).toBe(true);
  });
  it("one opening gives one message, a real reopening gives one more", async () => {
    await family.saveService(db, f1, c2, T0);
    await seats("open", 1);
    expect([await news(f1), await news(f2)]).toEqual([0, 1]);
    await seats("open", 2);
    // The week-old claim is confirmed again. That is not a new opening.
    await seats("open", 60 * 24 * 9);
    expect(await news(f2)).toBe(1);
    await seats("closed", 60 * 24 * 9 + 1); await seats("open", 60 * 24 * 9 + 2);
    expect(await news(f2)).toBe(2);
    await family.setAlert(db, f2, c2, false);
    await seats("waitlist", 60 * 24 * 9 + 3); await seats("open", 60 * 24 * 9 + 4);
    expect(await news(f2)).toBe(2);
  });
  it("two staff presses at once still give one message", async () => {
    await Promise.all([seats("open", 1), seats("open", 1)]);
    expect(await news(f2)).toBe(1);
  });
  it("stays silent without valid evidence and speaks once it is renewed", async () => {
    await db.query("update service_checks set valid_until = '2026-12-01' where service_id = $1", [c2]);
    await seats("open", 1);
    expect(await news(f2)).toBe(0);
    await reviewEvidence(db, verifier, c2, { id: randomUUID(), status: "verified", days: 30, note: "দেখা হয়েছে" }, at(2));
    expect(await news(f2)).toBe(1);
    expect((await listUpdates(db, f2))[0]!.body).not.toMatch(/বয়স|শিশু/);
  });
  it("another branch cannot open it, and nobody hears about the attempt", async () => {
    await expect(setCapacity(db, await actor(db, "school-a"), c2, "open", at(1))).rejects.toEqual(denied);
    expect(await news(f2)).toBe(0);
  });
  it("the version 7 upgrade adds samples without touching what families wrote", async () => {
    await family.saveService(db, f1, c2, T0);
    const goals = async () => (await db.query<{ n: number }>("select count(*)::int as n from goals"))[0]!.n;
    await db.query("insert into goals(id, family_id, title, kind, at) values (gen_random_uuid(), $1, 'নিজের লক্ষ্য', 'education', $2)", [f1.id, T0]);
    const before = await goals();
    await db.query("update demo_state set version = 6");
    expect(await seedIfEmpty(db, T0)).toBe(true);
    expect(await goals()).toBe(before);
    await db.query("update profiles set google_key = 'k' where id = $1", [f1.id]);
    await family.saveService(db, f1, c2, T0);
    await resetDemo(db, at(5));
    expect(await family.savedMap(db, f1)).toEqual({ [c2]: false });
  });
});
