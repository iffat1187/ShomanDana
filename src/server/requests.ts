import { createHash } from "node:crypto";
import { DAY, dhakaDay, hours } from "@/domain/format";
import { assess, standingBlocks } from "@/domain/match";
import {
  LANGUAGES, ageBand, type Area, type CaseState, type DeclineReason, type Kind, type Language,
  type Need, type Period, type ReferralState, type SharedField, type StudentLevel,
} from "@/domain/options";
import { scribeBlocks } from "@/domain/scribe";
import { getService, listScribes, lockService } from "./catalogue";
import type { Db, Queryable } from "./db";
import { Refusal, changed, notFound } from "./errors";
import type { Actor } from "./sessions";

export const REPLY_HOURS = 48;
export const CONSENT_DAYS = 30;

export type NewNeed = {
  age: number; area: Area; needs: Need[]; budget: number | null; period: Period;
  examOn?: string; language?: Language; level?: StudentLevel;
};
export type SendInput = {
  requestId: string; serviceId: string; caseId?: string; need?: NewNeed; scribeId?: string;
  consent: boolean; fields: SharedField[];
};
export type Receipt = { caseId: string; referralId: string };

export type Snapshot = {
  ageBand?: string; needs?: Need[]; examOn?: string; language?: Language; level?: StudentLevel; scribe?: string;
};

type CaseRow = {
  id: string; family_id: string; kind: Kind; age: number; area: Area; needs: Need[]; budget_bdt: number | null; period: Period;
  state: CaseState; exam_on: string | null; writing_language: Language | null; student_level: StudentLevel | null;
  opened_at: Date; started_at: Date | null; version: number;
};

/** The exact list a family reviews before sending. Nothing else leaves the case. */
export function sharedFields(kind: Kind, hasScribe: boolean): SharedField[] {
  return kind === "scribe"
    ? ["age_band", "needs", "exam_on", "writing_language", "student_level", ...(hasScribe ? ["scribe" as const] : [])]
    : ["age_band", "needs"];
}

const fingerprint = (action: string, input: unknown) => createHash("sha256").update(JSON.stringify([action, input])).digest("hex");

/** Returns the earlier result when the same person repeats the same action. */
async function replay(q: Queryable, actor: Actor, requestId: string, digest: string): Promise<Receipt | null> {
  const [e] = await q.query<{ case_id: string; referral_id: string; input_digest: string }>(
    "select case_id, referral_id, input_digest from events where actor_id = $1 and request_id = $2", [actor.id, requestId]);
  if (!e) return null;
  if (e.input_digest !== digest) throw new Refusal(409, "এই অনুরোধ নম্বর অন্য কাজে ব্যবহার হয়েছে। পেজটি নতুন করে খুলুন।");
  return { caseId: e.case_id, referralId: e.referral_id };
}

async function record(q: Queryable, e: {
  caseId: string; referralId: string; actorId: string | null; action: string; before: string | null; after: string;
  requestId: string; digest: string; now: Date;
}) {
  await q.query(
    `insert into events(case_id, referral_id, actor_id, action, before_state, after_state, request_id, input_digest, at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [e.caseId, e.referralId, e.actorId, e.action, e.before, e.after, e.requestId, e.digest, e.now]);
}

async function setCase(q: Queryable, id: string, state: CaseState, now: Date) {
  await q.query(
    "update cases set state = $2, started_at = case when $2 = 'started' then $3::timestamptz else null end, version = version + 1, updated_at = $3 where id = $1",
    [id, state, now]);
}

const systemId = (referralId: string) => {
  const h = createHash("sha256").update(`expire:${referralId}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

/**
 * Closes requests whose permission has run out, or whose branch may no longer
 * receive information. Runs before every private read and write.
 */
export async function closeLapsed(db: Db, now: Date) {
  const today = dhakaDay(now);
  const lapsed = await db.query<{ id: string; case_id: string }>(
    `select r.id, r.case_id from referrals r
     join consents c on c.id = r.consent_id join branches b on b.id = r.branch_id join organizations o on o.id = b.org_id
     where r.status in ('sent','offered')
       and (c.expires_at <= $1 or b.mandate_state <> 'active' or b.mandate_until < $2::date or o.identity_state <> 'verified')`,
    [now, today]);
  for (const { id, case_id } of lapsed) {
    await db.tx(async (q) => {
      await q.query("select id from cases where id = $1 for update", [case_id]);
      const [r] = await q.query<{ status: string }>("select status from referrals where id = $1 for update", [id]);
      if (!r || (r.status !== "sent" && r.status !== "offered")) return;
      await q.query("update referrals set status = 'expired', version = version + 1, updated_at = $2 where id = $1", [id, now]);
      await setCase(q, case_id, "needs_option", now);
      await record(q, { caseId: case_id, referralId: id, actorId: null, action: "expire", before: r.status, after: "expired", requestId: systemId(id), digest: "system", now });
    });
  }
}

function isUniqueClash(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505";
}

export async function sendRequest(db: Db, actor: Actor, input: SendInput, now: Date): Promise<Receipt> {
  if (actor.role !== "family") throw new Refusal(403, "শুধু পরিবারের অ্যাকাউন্ট থেকে অনুরোধ পাঠানো যায়।");
  if (!input.consent) throw new Refusal(422, "পাঠানোর আগে সম্মতি দিন।", { consent: "সম্মতির ঘরে টিক দিন" });
  await closeLapsed(db, now);
  const { requestId, ...rest } = input;
  const digest = fingerprint("send", rest);
  const run = () => db.tx(async (q) => {
    const again = await replay(q, actor, requestId, digest);
    if (again) return again;

    let current: CaseRow | null = null;
    if (input.caseId) {
      [current = null] = await q.query<CaseRow>("select * from cases where id = $1 and family_id = $2 for update", [input.caseId, actor.id]);
      if (!current) throw notFound();
      if (current.state !== "needs_option") throw new Refusal(409, "এই অনুরোধে এখন নতুন প্রতিষ্ঠান বাছার সুযোগ নেই।");
    }
    await lockService(q, input.serviceId);
    const service = await getService(q, input.serviceId);
    if (!service) throw notFound();
    if (current && current.kind !== service.kind) throw new Refusal(422, "একই ধরনের সেবা বেছে নিন।");

    const need: NewNeed | undefined = current
      ? { age: current.age, area: current.area, needs: current.needs, budget: current.budget_bdt, period: current.period,
          examOn: current.exam_on ?? undefined, language: current.writing_language ?? undefined, level: current.student_level ?? undefined }
      : input.need;
    if (!need) throw new Refusal(422, "আগে প্রয়োজনের তথ্য দিন।");

    const verdict = assess(service, { ...need, kind: service.kind }, now);
    if (verdict.group !== "now") {
      throw new Refusal(422, `এখন এই সেবায় পাঠানো যাচ্ছে না: ${[...verdict.blocks, ...verdict.asks].join("; ")}।`);
    }

    let scribeCode: string | undefined;
    if (service.kind === "scribe") {
      const fields: Record<string, string> = {};
      if (!need.examOn || need.examOn <= dhakaDay(now)) fields.examOn = "আজকের পরের একটি তারিখ দিন";
      if (!need.language) fields.language = "লেখার ভাষা বেছে নিন";
      else if (!service.languages.includes(need.language)) fields.language = `এই স্কুল ${LANGUAGES[need.language]} পরীক্ষার অনুরোধ নেয় না`;
      if (!need.level) fields.level = "শিক্ষার্থীর শ্রেণি বেছে নিন";
      if (Object.keys(fields).length) throw new Refusal(422, "পরীক্ষার তথ্য ঠিক করুন।", fields);
      if (input.scribeId) {
        const scribe = (await listScribes(q, service.branchId)).find((s) => s.id === input.scribeId);
        if (!scribe) throw notFound();
        const blocks = scribeBlocks(scribe, { examOn: need.examOn!, language: need.language!, level: need.level! });
        if (blocks.length) throw new Refusal(409, `${scribe.code}-কে এখন অনুরোধ করা যাচ্ছে না: ${blocks.join("; ")}।`);
        scribeCode = scribe.code;
      }
    } else if (input.scribeId) throw new Refusal(422, "এই সেবায় শ্রুতিলেখক বাছা যায় না।");

    const expected = sharedFields(service.kind, Boolean(scribeCode));
    if ([...input.fields].sort().join() !== [...expected].sort().join()) {
      throw new Refusal(409, "কী তথ্য যাবে তা বদলেছে। তালিকাটি আবার দেখে সম্মতি দিন।");
    }

    let caseId = current?.id;
    if (!caseId) {
      const isExam = service.kind === "scribe";
      const [c] = await q.query<{ id: string }>(
        `insert into cases(family_id, kind, age, area, needs, budget_bdt, period, state, exam_on, writing_language, student_level, opened_at, updated_at)
         values ($1,$2,$3,$4,$5,$6,$7,'waiting',$8,$9,$10,$11,$11) returning id`,
        [actor.id, service.kind, need.age, need.area, need.needs, need.budget, need.period,
          isExam ? need.examOn : null, isExam ? need.language : null, isExam ? need.level : null, now]);
      caseId = c!.id;
    } else await setCase(q, caseId, "waiting", now);

    const shared: Snapshot = { ageBand: ageBand(need.age), needs: need.needs };
    if (service.kind === "scribe") Object.assign(shared, { examOn: need.examOn, language: need.language, level: need.level, scribe: scribeCode });

    const [consent] = await q.query<{ id: string }>(
      `insert into consents(case_id, service_id, branch_id, granted_by, purpose, field_keys, granted_at, expires_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
      [caseId, service.id, service.branchId, actor.id, "এই সেবা পাওয়া যাবে কি না জানা", expected, now, new Date(now.getTime() + CONSENT_DAYS * DAY)]);
    const [referral] = await q.query<{ id: string }>(
      `insert into referrals(case_id, service_id, branch_id, consent_id, scribe_id, exam_on, status, shared, sent_at, due_at, updated_at)
       values ($1,$2,$3,$4,$5,$6,'sent',$7,$8,$9,$8) returning id`,
      [caseId, service.id, service.branchId, consent!.id, input.scribeId ?? null, service.kind === "scribe" ? need.examOn : null,
        JSON.stringify(shared), now, new Date(now.getTime() + hours(REPLY_HOURS))]);
    await record(q, { caseId, referralId: referral!.id, actorId: actor.id, action: "send", before: current?.state ?? null, after: "sent", requestId, digest, now });
    return { caseId, referralId: referral!.id };
  });
  try {
    return await run();
  } catch (error) {
    if (!isUniqueClash(error)) throw error;
    // Two copies of the same press can race. The second one now finds the first.
    const again = await replay(db, actor, requestId, digest);
    if (again) return again;
    throw changed();
  }
}

type ReferralRow = {
  id: string; case_id: string; branch_id: string; service_id: string; status: ReferralState; version: number; expires_at: Date; revoked_at: Date | null;
};

async function lockReferral(q: Queryable, id: string): Promise<{ r: ReferralRow; c: CaseRow }> {
  const [found] = await q.query<{ case_id: string }>("select case_id from referrals where id = $1", [id]);
  if (!found) throw notFound();
  const [c] = await q.query<CaseRow>("select * from cases where id = $1 for update", [found.case_id]);
  const [r] = await q.query<ReferralRow>(
    "select r.*, k.expires_at, k.revoked_at from referrals r join consents k on k.id = r.consent_id where r.id = $1 for update of r", [id]);
  if (!c || !r) throw notFound();
  return { r, c };
}

export type ReplyInput = { requestId: string; version: number } & (
  | { kind: "visit"; visitAt: Date }
  | { kind: "decline"; reason: DeclineReason }
);

export async function replyToRequest(db: Db, actor: Actor, referralId: string, input: ReplyInput, now: Date): Promise<Receipt> {
  if (actor.role !== "staff" || !actor.branchId) throw notFound();
  await closeLapsed(db, now);
  const { requestId, ...rest } = input;
  const digest = fingerprint("reply", [referralId, rest]);
  return db.tx(async (q) => {
    const { r, c } = await lockReferral(q, referralId);
    if (r.branch_id !== actor.branchId) throw notFound();
    const again = await replay(q, actor, requestId, digest);
    if (again) return again;
    if (r.revoked_at || r.expires_at <= now || r.status !== "sent" || r.version !== input.version) throw changed();
    const service = await getService(q, r.service_id);
    if (!service || standingBlocks(service, now).length) throw new Refusal(409, "সেবাটির যাচাই এখন চালু নেই, তাই উত্তর দেওয়া যাচ্ছে না।");

    if (input.kind === "visit") {
      if (input.visitAt <= now) throw new Refusal(422, "ভবিষ্যতের একটি সময় দিন।", { visitAt: "ভবিষ্যতের একটি সময় দিন" });
      if (c.exam_on && dhakaDay(input.visitAt) >= c.exam_on) {
        throw new Refusal(422, "পরীক্ষার আগের দিন বা তার আগে সময় দিন।", { visitAt: "পরীক্ষার আগের একটি দিন বেছে নিন" });
      }
      await q.query("update referrals set status = 'offered', visit_at = $2, responded_by = $3, responded_at = $4, version = version + 1, updated_at = $4 where id = $1",
        [r.id, input.visitAt, actor.id, now]);
      await setCase(q, c.id, "visit", now);
    } else {
      if (input.reason === "scribe_unavailable" && c.kind !== "scribe") throw new Refusal(422, "এই কারণটি এখানে চলে না।");
      await q.query("update referrals set status = 'declined', reason = $2, responded_by = $3, responded_at = $4, version = version + 1, updated_at = $4 where id = $1",
        [r.id, input.reason, actor.id, now]);
      await setCase(q, c.id, "needs_option", now);
      // A full class stops new requests to this one service. Other services are untouched.
      if (input.reason === "full") await q.query("update services set capacity = 'closed', capacity_at = $2, updated_at = $2 where id = $1", [r.service_id, now]);
    }
    await record(q, { caseId: c.id, referralId: r.id, actorId: actor.id, action: input.kind, before: "sent", after: input.kind === "visit" ? "offered" : "declined", requestId, digest, now });
    return { caseId: c.id, referralId: r.id };
  });
}

export async function revokeRequest(db: Db, actor: Actor, referralId: string, input: { requestId: string; version: number }, now: Date): Promise<Receipt> {
  if (actor.role !== "family") throw notFound();
  const digest = fingerprint("revoke", [referralId, input.version]);
  return db.tx(async (q) => {
    const { r, c } = await lockReferral(q, referralId);
    if (c.family_id !== actor.id) throw notFound();
    const again = await replay(q, actor, input.requestId, digest);
    if (again) return again;
    if ((r.status !== "sent" && r.status !== "offered") || r.version !== input.version) throw changed();
    await q.query("update consents set revoked_at = $2 where id = (select consent_id from referrals where id = $1)", [r.id, now]);
    await q.query("update referrals set status = 'revoked', version = version + 1, updated_at = $2 where id = $1", [r.id, now]);
    await setCase(q, c.id, "needs_option", now);
    await record(q, { caseId: c.id, referralId: r.id, actorId: actor.id, action: "revoke", before: r.status, after: "revoked", requestId: input.requestId, digest, now });
    return { caseId: c.id, referralId: r.id };
  });
}

export async function confirmOutcome(
  db: Db, actor: Actor, caseId: string,
  input: { requestId: string; referralId: string; version: number; outcome: "started" | "not_started" }, now: Date,
): Promise<Receipt> {
  if (actor.role !== "family") throw notFound();
  await closeLapsed(db, now);
  const { requestId, ...rest } = input;
  const digest = fingerprint("outcome", [caseId, rest]);
  return db.tx(async (q) => {
    const { r, c } = await lockReferral(q, input.referralId);
    if (c.id !== caseId || c.family_id !== actor.id) throw notFound();
    const again = await replay(q, actor, requestId, digest);
    if (again) return again;
    if (r.status !== "offered" || r.version !== input.version) throw changed();
    const started = input.outcome === "started";
    await q.query("update referrals set status = $2, version = version + 1, updated_at = $3 where id = $1", [r.id, started ? "received" : "unmet", now]);
    await setCase(q, c.id, started ? "started" : "needs_option", now);
    await record(q, { caseId: c.id, referralId: r.id, actorId: actor.id, action: input.outcome, before: "offered", after: started ? "received" : "unmet", requestId, digest, now });
    return { caseId: c.id, referralId: r.id };
  });
}

export type Attempt = {
  id: string; serviceId: string; serviceTitle: string; orgName: string; branchLabel: string; visitNote: string; status: ReferralState; version: number;
  sentAt: Date; dueAt: Date; visitAt: Date | null; reason: DeclineReason | null; respondedAt: Date | null; expiresAt: Date;
  updatedAt: Date; scribeId: string | null; scribeCode: string | null; fields: SharedField[];
};
export type CaseView = {
  id: string; kind: Kind; age: number; area: Area; needs: Need[]; budget: number | null; period: Period; state: CaseState;
  examOn: string | null; language: Language | null; level: StudentLevel | null; openedAt: Date; startedAt: Date | null; attempts: Attempt[];
};

async function loadCases(db: Db, familyId: string, caseId: string | null): Promise<CaseView[]> {
  const cases = await db.query<CaseRow>(
    "select * from cases where family_id = $1 and ($2::uuid is null or id = $2) order by opened_at desc", [familyId, caseId]);
  if (!cases.length) return [];
  const attempts = await db.query<{
    id: string; case_id: string; service_id: string; title: string; org: string; label: string; visit_note: string; status: ReferralState;
    version: number; sent_at: Date; due_at: Date; visit_at: Date | null; reason: DeclineReason | null; responded_at: Date | null;
    expires_at: Date; updated_at: Date; scribe_id: string | null; scribe_code: string | null; field_keys: SharedField[];
  }>(
    `select r.*, s.title, o.name as org, b.label, b.visit_note, k.expires_at, k.field_keys, w.code as scribe_code
     from referrals r join services s on s.id = r.service_id join branches b on b.id = r.branch_id
     join organizations o on o.id = b.org_id join consents k on k.id = r.consent_id left join scribes w on w.id = r.scribe_id
     where r.case_id = any($1::uuid[]) order by r.sent_at, r.created_at`, [cases.map((c) => c.id)]);
  return cases.map((c) => ({
    id: c.id, kind: c.kind, age: c.age, area: c.area, needs: c.needs, budget: c.budget_bdt, period: c.period, state: c.state,
    examOn: c.exam_on, language: c.writing_language, level: c.student_level, openedAt: c.opened_at, startedAt: c.started_at,
    attempts: attempts.filter((a) => a.case_id === c.id).map((a) => ({
      id: a.id, serviceId: a.service_id, serviceTitle: a.title, orgName: a.org, branchLabel: a.label, visitNote: a.visit_note,
      status: a.status, version: a.version, sentAt: a.sent_at, dueAt: a.due_at, visitAt: a.visit_at, reason: a.reason,
      respondedAt: a.responded_at, expiresAt: a.expires_at, updatedAt: a.updated_at, scribeId: a.scribe_id,
      scribeCode: a.scribe_code, fields: a.field_keys,
    })),
  }));
}

export async function listCases(db: Db, actor: Actor, now: Date): Promise<CaseView[]> {
  if (actor.role !== "family") throw notFound();
  await closeLapsed(db, now);
  return loadCases(db, actor.id, null);
}

export async function getCase(db: Db, actor: Actor, id: string, now: Date): Promise<CaseView> {
  if (actor.role !== "family") throw notFound();
  await closeLapsed(db, now);
  const [c] = await loadCases(db, actor.id, id);
  if (!c) throw notFound();
  return c;
}

/** Services already tried without success in this case. A refused scribe does not rule out the school. */
export function failedServices(c: CaseView): string[] {
  return c.attempts
    .filter((a) => ["declined", "revoked", "expired", "unmet"].includes(a.status))
    .filter((a) => c.kind !== "scribe" || a.reason === "full" || a.reason === "unsuitable")
    .map((a) => a.serviceId);
}

export function failedScribes(c: CaseView): string[] {
  return c.attempts.filter((a) => a.scribeId && ["declined", "unmet"].includes(a.status)).map((a) => a.scribeId!);
}

export type InboxItem = {
  id: string; reference: string; serviceTitle: string; kind: Kind; status: "sent" | "offered"; version: number; sentAt: Date; dueAt: Date;
  visitAt: Date | null; late: boolean; shared: Snapshot;
};

export async function listInbox(db: Db, actor: Actor, now: Date): Promise<InboxItem[]> {
  if (actor.role !== "staff" || !actor.branchId) throw notFound();
  await closeLapsed(db, now);
  const rows = await db.query<{
    id: string; service_id: string; title: string; kind: Kind; status: "sent" | "offered"; version: number; sent_at: Date; due_at: Date; visit_at: Date | null; shared: Snapshot;
  }>(
    `select r.id, r.service_id, s.title, s.kind, r.status, r.version, r.sent_at, r.due_at, r.visit_at, r.shared
     from referrals r join services s on s.id = r.service_id join consents k on k.id = r.consent_id
     where r.branch_id = $1 and r.status in ('sent','offered') and k.revoked_at is null and k.expires_at > $2
     order by r.status desc, r.due_at`, [actor.branchId, now]);
  const usable = new Map<string, boolean>();
  for (const id of new Set(rows.map((r) => r.service_id))) {
    const s = await getService(db, id);
    usable.set(id, Boolean(s && standingBlocks(s, now).length === 0));
  }
  return rows.filter((r) => usable.get(r.service_id)).map((r) => ({
    id: r.id, reference: r.id.slice(0, 6).toUpperCase(), serviceTitle: r.title, kind: r.kind, status: r.status, version: r.version,
    sentAt: r.sent_at, dueAt: r.due_at, visitAt: r.visit_at, late: r.status === "sent" && r.due_at < now, shared: r.shared,
  }));
}

