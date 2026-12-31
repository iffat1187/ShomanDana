import { DAY, addDays, dhakaDay } from "@/domain/format";
import type { Db } from "./db";

/**
 * Four more made-up places for trying the map and the search across several
 * schools. They are for tests and local use, and are not part of the demo.
 */
const PLACES: { code: string; name: string; area: string; point: [number, number] | null; mandate: number; programmes: { kind: string; title: string; supports?: string[]; fee?: number | null }[]; scribes: { code: string; level: string; languages: string[]; busy?: boolean }[] }[] = [
  { code: "E", name: "স্কুল ঙ (কাল্পনিক)", area: "ashulia", point: [23.9012, 90.3177], mandate: 60, programmes: [{ kind: "scribe", title: "শ্রুতিলেখক সহায়তা ডেস্ক" }], scribes: [{ code: "শ্রু-১১", level: "8", languages: ["bn", "en"] }, { code: "শ্রু-১২", level: "10", languages: ["bn"] }] },
  // Close to the north centre, but nobody is ever free.
  { code: "F", name: "স্কুল চ (কাল্পনিক)", area: "savar", point: [23.8836, 90.2705], mandate: 60, programmes: [{ kind: "scribe", title: "শ্রুতিলেখক ডেস্ক" }, { kind: "education", title: "ইশারা ভাষার ক্লাস", supports: ["sign"], fee: 300 }], scribes: [{ code: "শ্রু-২১", level: "8", languages: ["bn"], busy: true }] },
  { code: "G", name: "স্কুল ছ (কাল্পনিক)", area: "savar", point: [23.8743, 90.2639], mandate: -3, programmes: [{ kind: "scribe", title: "মেয়াদ শেষ হওয়া ডেস্ক" }], scribes: [{ code: "শ্রু-৩১", level: "8", languages: ["bn"] }] },
  { code: "H", name: "স্কুল জ (কাল্পনিক)", area: "dhamrai", point: null, mandate: 60, programmes: [{ kind: "scribe", title: "ধামরাই শ্রুতিলেখক ডেস্ক" }], scribes: [{ code: "শ্রু-৪১", level: "7", languages: ["bn"] }] },
];

export async function addNearbySamples(db: Db, now: Date) {
  const today = dhakaDay(now);
  const check = (q: Pick<Db, "query">, serviceId: string) => q.query("insert into service_checks(service_id, status, evidence_ref, scope, checked_at, valid_until) values ($1,'verified','ডেমো প্রমাণপত্র','শুধু এই সেবা',$2,$3)", [serviceId, new Date(now.getTime() - DAY), addDays(today, 30)]);
  await db.tx(async (q) => {
    // A demo reset clears every check, so places added earlier get theirs back.
    for (const s of await q.query<{ id: string }>("select s.id from services s join branches b on b.id = s.branch_id where b.code = any($1) and not exists (select 1 from service_checks c where c.service_id = s.id)", [PLACES.map((p) => p.code)])) await check(q, s.id);
    for (const p of PLACES) {
      if ((await q.query("select 1 from branches where code = $1", [p.code])).length) continue;
      const [org] = await q.query<{ id: string }>("insert into organizations(name, kind, identity_state, source_ref, reviewed_on) values ($1,'school','verified','ডেমো তথ্য',$2) returning id", [p.name, today]);
      const [branch] = await q.query<{ id: string }>(
        `insert into branches(org_id, code, label, area, contact_hint, mandate_state, mandate_until, lat, lng, location_source, location_public, location_checked_on)
         values ($1,$2,'পরীক্ষার নমুনা শাখা',$3,'প্রতিষ্ঠানের সহায়তা ডেস্ক','active',$4,$5,$6,$7,$8,$9) returning id`,
        [org!.id, p.code, p.area, addDays(today, p.mandate), p.point?.[0] ?? null, p.point?.[1] ?? null, p.point && "ডেমোর জন্য বানানো", Boolean(p.point), p.point && today]);
      for (const [i, s] of p.programmes.entries()) {
        const [service] = await q.query<{ id: string }>(
          `insert into services(branch_id, code, kind, title, summary, min_age, max_age, supports, languages, schedule, fee_bdt, fee_period, capacity, capacity_at)
           values ($1,$2,$3,$4,'শুধু পরীক্ষার জন্য বানানো সেবা।',6,17,$5,'{bn}','কর্মদিবসে',$6,'month','open',$7) returning id`,
          [branch!.id, `${p.code}${i + 1}`, s.kind, s.title, s.supports ?? [], s.fee ?? 0, new Date(now.getTime() - DAY)]);
        await check(q, service!.id);
      }
      for (const s of p.scribes) {
        await q.query("insert into scribes(branch_id, code, level, languages, subjects, area, busy_on) values ($1,$2,$3,$4,'বাংলা, গণিত',$5,$6)",
          [branch!.id, s.code, s.level, s.languages, p.area, s.busy ? Array.from({ length: 60 }, (_, d) => addDays(today, d)) : []]);
      }
    }
  });
}
