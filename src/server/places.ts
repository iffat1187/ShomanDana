import { serviceAvailability } from "@/domain/match";
import type { Area, Language } from "@/domain/options";
import { programmeState, type BranchCard, type PlacePoint } from "@/domain/place";
import { findScribes, rankOf, type ExamNeed, type ScribeFacts } from "@/domain/scribe";
import { listScribesOf, listServices, type Service } from "./catalogue";
import type { Queryable } from "./db";

/** Every published branch with its own programmes. Two programmes at one address are one branch. */
export async function listBranches(q: Queryable, now: Date): Promise<BranchCard[]> {
  const out = new Map<string, BranchCard>();
  for (const s of await listServices(q)) {
    const b = out.get(s.branchId) ?? {
      id: s.branchId, orgId: s.orgId, org: s.orgName, label: s.branchLabel, area: s.area, point: s.point,
      entrance: s.entrance, route: s.route, toilet: s.toilet, accessCheckedOn: s.accessCheckedOn, programmes: [],
    };
    b.programmes.push({
      id: s.id, kind: s.kind, title: s.title, minAge: s.minAge, maxAge: s.maxAge, supports: s.supports, feeBdt: s.feeBdt, feePeriod: s.feePeriod,
      state: programmeState(s, now), checkedAt: s.check?.checkedAt ?? null, capacityAt: s.capacityAt,
    });
    out.set(s.branchId, b);
  }
  return [...out.values()];
}

/** Exam centres people can measure from. */
export type CentrePoint = PlacePoint & { code: string; name: string; area: Area };
export const listCentrePoints = (q: Queryable) =>
  q.query<CentrePoint>("select code, name, area, lat, lng, location_demo as demo from centres where lat is not null order by code");

/** What a visitor may see of a scribe. Busy days and promises stay on the server. */
export type PublicScribe = Pick<ScribeFacts, "id" | "code" | "level" | "languages" | "subjects">;
export type PublicScribeMatch = { scribe: PublicScribe; reasons: string[] };
export type ScribeBranch = {
  id: string; serviceId: string; org: string; label: string; area: Area; point: PlacePoint | null;
  checkedAt: Date; capacityAt: Date; found: PublicScribeMatch[]; free: number;
};

/** All schools that can take a scribe request today. */
export const scribeSchools = async (q: Queryable, now: Date): Promise<Service[]> =>
  (await listServices(q, "scribe")).filter((s) => serviceAvailability(s, now).group === "now");

const publicMatch = ({ scribe: s, reasons }: ReturnType<typeof findScribes>[number]): PublicScribeMatch =>
  ({ scribe: { id: s.id, code: s.code, level: s.level, languages: s.languages, subjects: s.subjects }, reasons });

/** Each school keeps its own scribes and its own request link. Schools with someone free come first. */
export async function matchSchools(q: Queryable, schools: Service[], need: ExamNeed): Promise<ScribeBranch[]> {
  const fit = schools.filter((s) => s.languages.includes(need.language satisfies Language));
  const one = [...new Map(fit.map((s) => [s.branchId, s])).values()];
  const scribes = await listScribesOf(q, one.map((s) => s.branchId));
  return one.map((s): ScribeBranch => {
    const found = findScribes(scribes.get(s.branchId) ?? [], need).map(publicMatch);
    return {
      id: s.branchId, serviceId: s.id, org: s.orgName, label: s.branchLabel, area: s.area, point: s.point,
      checkedAt: s.check!.checkedAt, capacityAt: s.capacityAt, found, free: found.filter((f) => !f.reasons.length).length,
    };
  }).sort((a, b) => Number(b.free > 0) - Number(a.free > 0) || (b.free && a.free ? rankOf(b.found[0]!.scribe.level) - rankOf(a.found[0]!.scribe.level) : 0) || a.id.localeCompare(b.id));
}
