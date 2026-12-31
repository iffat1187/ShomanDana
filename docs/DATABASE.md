# Logical data model

[Workflow contract](ARCHITECTURE.md) · [Transitions](ALGORITHMS.md) · [Scope](ROLES.md)

Design only. No SQL or live database. Use UUID primary keys named id and a created_at timestamp with time zone throughout. Mutable records also have updated_at and a positive integer version. A question mark denotes nullable. FK means a foreign key. Store money as whole BDT for this prototype. Dates represent the local day, instants are stored with timezone awareness and rendered in Asia/Dhaka.

## Relationships

- One organization → many branches → many services → many dated checks. A service belongs to one branch for its lifetime. A move creates a new identity and requires fresh consent.
- One authenticated subject → one profile. A Staff profile has one branch in P0. One Family profile → many cases → many referrals, at most one active per case.
- One referral → one new consent. A consent is for one case, branch, service, purpose, grantor and exact field list. A failed transaction saves neither grant nor referral.
- One case → many events. An event may reference a referral from that same case. Denial logs without an authorized case are separate operational records.

## Core data dictionary

| Record | Attributes beyond common keys | Integrity and access |
| --- | --- | --- |
| organizations | name text, kind enum, identity_state enum, source_ref text, reviewed_on date | Kinds school, rehab, ngo. Identity pending, verified or suspended. Only a safe public projection. A name is not a unique key. |
| branches | org_id FK organizations, label text, area text, contact_hint text, mandate_state enum, mandate_until date | Unique organization and label. Mandate active, pending or suspended. Public hint describes an institutional channel. |
| profiles | id also FK to authentication subject, role enum, active bool, alias text, branch_id FK branches? | In P0 branch is required only for Staff. Family has none. No credential stored here. Role changes require trusted assignment. |
| services | branch_id FK branches, kind enum, title text, min_age int, max_age int, supports text array, missing text array, languages text array, schedule text | Kind education, therapy, reentry, materials, fee_help or scribe. Inclusive bounds within 0–17. Supported and confirmed-missing codes never overlap. Absent from both means unknown. |
| services continued | fee_bdt int?, fee_period enum, capacity enum, capacity_at instant, public bool | Same table. Nonnegative fee, null unknown, zero free. Monthly, once or not applicable. Capacity open, waitlist, closed or unknown. Keep update time independent of identity evidence. |
| service_checks | service_id FK services, status enum, evidence_ref text, scope text, checked_at instant, valid_until date | Verified, pending or suspended. Newest check wins, including suspension. A check is about this programme only. Keep underlying documents private. |
| cases | family_id FK profiles, kind enum, age int, area text, needs text array, budget_bdt int?, period enum, state enum, opened_at instant, started_at instant?, exam_on date?, writing_language text? | Owner only. Nonnegative budget. Exam date and language required together only for a scribe request. A started case has exactly one first confirmation time. |
| consents | case_id FK cases, service_id FK services, branch_id FK branches, granted_by FK profiles, purpose text, field_keys text array, granted_at instant, expires_at instant, revoked_at instant? | Grantor must own case. Expiry after grant. Recipient immutable. Revocation cannot be undone. Do not store unsupported fields. |
| referrals | case_id FK cases, service_id FK services, branch_id FK branches, consent_id FK consents unique, status enum, shared JSON object, due_at instant, visit_at instant?, reason enum?, responded_by FK profiles? | Recipient sees only authorized active snapshot. Offer needs a future visit when written. Decline needs a reason, such as full or unsuitable. Authorization must match the exact service and branch. |
| events | case_id FK cases, referral_id FK referrals?, actor_id FK profiles?, action text, before_state text?, after_state text, request_id UUID, input_digest text | One append-only change record per accepted operation. A null actor is reserved for a system expiry with its own unique operation ID. Do not log answers, credentials or identifiers outside scope. |

### Constraints and lookup paths

- Enforce the service/branch pair and the consent/case/service/branch tuple through matching unique keys and composite references. Enforce a consistent case and referral pair in events.
- A conditional unique constraint on case_id for sent or offered referrals prevents two active attempts. A second condition protects one received referral per case. Before accepting a replacement, close a stale active attempt transactionally.
- Make actor and request ID unique for signed-in operations, and enforce a unique system request ID for automatic expiry. Associate the operation, subject and payload fingerprint to distinguish accidental reuse. Use a single summarized event per operation.
- Index branches by area, services by branch and kind, checks by service and descending checked_at with deterministic ID tie-break, cases by owner and opening time, referrals by service/status/due time and events by case/time.
- Age and budget stay private. The recipient gets only an age band, approved practical needs and, for B2 only, authorized exam date and language. Keep staff-only reasons separate from safe family-facing messages. Use server-scoped reads and database policies together.

## Additional records after P0

| Feature family | Tables and essential references | Important constraint |
| --- | --- | --- |
| S05, S19, S21–S25 | assignments(case, worker, scope, until), plans(family, goal), tasks(plan, case, owner, due, status), costs(case, category, amount, period, confirmed) | Only assigned and current access. Never pool provider permissions across cases. |
| S12, S14–S15, S26–S28 | evidence(branch, reviewer, issuer, expires), flags(service, reporter, status), incidents(assigned_to, scope, status), memberships(user, role, scope, until) | No self-approval. Reports private. Analytics derived from eligible records. |
| S29–S30, E60 | resources(service, source, locale, reviewed_at, expires, usage_rights, revision) | Only reviewed, current public facts and permitted materials. |
| E01–E10, E33–E35 | exams(authority, source, revision), centres(area, access), papers(exam, centre, report_at, start_at, end_at, room, meeting_point, revision), entries(candidate, paper, case?, extra_minutes), adjustments(entry, kind, decision) | Unique candidate and paper. One decision per adjustment. Preserve previous versions. |
| E11–E20, E36–E37 | scribes(profile, languages, verification), availability(scribe, interval), bookings(entry, scribe, role, interval, answer), reviews(booking, officer, decision, revision) | Distinct primary and standby. No overlap for committed primary or standby work. |
| E21–E30 | sessions(booking, paper_revision, round, state), answers(session, participant, values, confirmed_at) | One answer per participant per round. Hide pending answers from the counterpart. |
| E31–E40, E54–E55 | checkins(entry, booking, verified_by, arrived_at), help_cases(entry, type, owner, next_update, state) | One active help issue of the same type per entry. Attendance requires verification. |
| E41–E53, E56–E60 | journeys(from_entry, to_entry, travel, delay, rest), expenses(journey, category, amount), notices(paper, revision), updates(recipient, read_at), results(entry, source, status), preferences(profile, locale, display) | Cost once per source. Recalculate affected records only. Restrict private results to owner. |
| H2, H4 | family_prefs(profile, age band, area, needs, goal, budget, period), saved_services(profile, service, alert), service_alerts(profile, service, opening), services.opening | One saved row per family and service. One message per family, service and opening. |

## Retention and correction decisions

Use fictional records only. End access immediately on revocation, mandate loss or expiry. Keep the minimum history needed for the family and safe audit. Never imply a previously seen snapshot has been erased from a person's memory. For a future real pilot, agree authority, correction rights, retention periods and deletion or anonymization rules with qualified local reviewers first. No indefinite child data collection is approved by this design.
