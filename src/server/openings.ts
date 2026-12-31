import { openNow } from "@/domain/match";
import { getService } from "./catalogue";
import type { Queryable } from "./db";

/**
 * Runs a change to one service and tells the families who asked, if that change
 * made it open. The service row must already be locked. Each opening has its own
 * number, so a repeated "open" or a refreshed date sends nothing twice.
 */
export async function withOpening(q: Queryable, serviceId: string, now: Date, work: () => Promise<unknown>) {
  const before = await getService(q, serviceId);
  await work();
  const after = await getService(q, serviceId);
  if (!after) return;
  if (after.capacity === "open" && before?.capacity !== "open") await q.query("update services set opening = opening + 1 where id = $1", [serviceId]);
  if (!openNow(after, now) || (before && openNow(before, now))) return;
  await q.query(
    `with due as (
       insert into service_alerts(profile_id, service_id, opening)
       select v.profile_id, s.id, s.opening from saved_services v join services s on s.id = v.service_id join profiles p on p.id = v.profile_id
       where s.id = $1 and v.alert and p.active and p.role = 'family' on conflict do nothing returning profile_id)
     insert into updates(profile_id, body, href, at) select profile_id, $2, $3, $4 from due`,
    [serviceId, `“${after.title}”-এ আসন খোলার খবর এসেছে। এখনকার অবস্থা দেখে নিন।`, `/services/${serviceId}`, now]);
}
