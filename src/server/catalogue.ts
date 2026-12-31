import type { Area, Kind, Language, Need, Period, ScribeLevel } from "@/domain/options";
import type { ServiceFacts } from "@/domain/match";
import type { PlacePoint } from "@/domain/place";
import type { ScribeFacts } from "@/domain/scribe";
import type { Queryable } from "./db";

type ServiceRow = {
  id: string; code: string; branch_id: string; org_id: string; lat: number | null; lng: number | null; location_demo: boolean; location_public: boolean; kind: Kind; title: string; summary: string; label: string; org: string; area: Area;
  contact_hint: string; visit_note: string; min_age: number; max_age: number; supports: Need[]; missing: Need[];
  languages: string[]; schedule: string; fee_bdt: number | null; fee_period: Period; capacity: ServiceFacts["capacity"];
  capacity_at: Date; public: boolean; identity_state: ServiceFacts["identityState"];
  mandate_state: ServiceFacts["mandateState"]; mandate_until: string;
  entrance: string | null; route: string | null; toilet: string | null; access_checked_on: string | null;
  check_status: "verified" | "pending" | "suspended" | null; check_scope: string; checked_at: Date; valid_until: string;
};

export type Service = ServiceFacts & { branchId: string; orgId: string; point: PlacePoint | null; contactHint: string; visitNote: string; entrance: string | null; route: string | null; toilet: string | null; accessCheckedOn: string | null };

const SELECT = `
  select s.*, b.label, b.area, b.contact_hint, b.visit_note, b.entrance, b.route, b.toilet, b.access_checked_on, b.mandate_state, b.mandate_until, b.lat, b.lng, b.location_demo, b.location_public,
         o.id as org_id, o.name as org, o.identity_state, c.status as check_status, c.scope as check_scope, c.checked_at, c.valid_until
  from services s
  join branches b on b.id = s.branch_id
  join organizations o on o.id = b.org_id
  left join lateral (
    select * from service_checks k where k.service_id = s.id order by k.checked_at desc, k.id limit 1
  ) c on true`;

function toService(r: ServiceRow): Service {
  return {
    id: r.id, code: r.code, branchId: r.branch_id, orgId: r.org_id,
    point: r.location_public && r.lat !== null && r.lng !== null ? { lat: r.lat, lng: r.lng, demo: r.location_demo } : null, kind: r.kind, title: r.title, summary: r.summary, branchLabel: r.label,
    orgName: r.org, area: r.area, contactHint: r.contact_hint, visitNote: r.visit_note,
    entrance: r.entrance, route: r.route, toilet: r.toilet, accessCheckedOn: r.access_checked_on, minAge: r.min_age, maxAge: r.max_age,
    supports: r.supports, missing: r.missing, languages: r.languages, schedule: r.schedule, feeBdt: r.fee_bdt,
    feePeriod: r.fee_period, capacity: r.capacity, capacityAt: r.capacity_at, published: r.public,
    identityState: r.identity_state, mandateState: r.mandate_state, mandateUntil: r.mandate_until,
    check: r.check_status ? { status: r.check_status, scope: r.check_scope, checkedAt: r.checked_at, validUntil: r.valid_until } : null,
  };
}

export async function listServices(q: Queryable, kind?: Kind): Promise<Service[]> {
  return (await q.query<ServiceRow>(`${SELECT} where s.public and ($1::text is null or s.kind = $1) order by s.code`, [kind ?? null])).map(toService);
}

export async function getService(q: Queryable, id: string): Promise<Service | null> {
  const [r] = await q.query<ServiceRow>(`${SELECT} where s.id = $1 and s.public`, [id]);
  return r ? toService(r) : null;
}

/** Holds the service still while a request is being written. */
export async function lockService(q: Queryable, id: string) {
  await q.query("select id from services where id = $1 for update", [id]);
}

type ScribeRow = { branch_id: string; id: string; code: string; level: ScribeLevel; languages: Language[]; subjects: string; busy_on: string[]; promised: string[]; active: boolean };

/** One query for any number of branches. Each scribe stays with their own branch. */
export async function listScribesOf(q: Queryable, branchIds: string[]): Promise<Map<string, ScribeFacts[]>> {
  const rows = await q.query<ScribeRow>(
    `select s.branch_id, s.id, s.code, s.level, s.languages, s.subjects, s.busy_on::date[] as busy_on, s.active,
       coalesce((select array_agg(r.exam_on::text) from referrals r
         where r.scribe_id = s.id and r.status in ('sent','offered','received')), '{}')
       || coalesce((select array_agg((v.report_at at time zone 'Asia/Dhaka')::date::text) from bookings b join entry_papers ep on ep.id = b.entry_paper_id
         join papers p on p.id = ep.paper_id join paper_versions v on v.paper_id = p.id and v.revision = p.revision
         where b.scribe_id = s.id and b.state in ('accepted','approved')), '{}') as promised
     from scribes s where s.branch_id = any($1::uuid[]) order by s.code`, [branchIds]);
  const out = new Map<string, ScribeFacts[]>(branchIds.map((id) => [id, []]));
  for (const r of rows) out.get(r.branch_id)!.push({
    id: r.id, code: r.code, level: r.level, languages: r.languages, subjects: r.subjects,
    takenOn: [...r.busy_on, ...r.promised], active: r.active,
  });
  return out;
}
export const listScribes = async (q: Queryable, branchId: string) => (await listScribesOf(q, [branchId])).get(branchId)!;
