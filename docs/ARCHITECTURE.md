# Architecture and application contracts

[Product](PRD.md) · [Data](DATABASE.md) · [Roles](ROLES.md) · [Rules](ALGORITHMS.md)

**Proposed architecture.** One responsive Next.js App Router project with TypeScript. Tailwind CSS and native accessible controls for the interface, Zod for server validation, Supabase Auth and managed PostgreSQL for durable data. This is a proposal. No dependencies, services, deployments or accounts have been created.

## System boundaries

> Family browser or staff browser → HTTPS route → verified server session and object authorization → domain decisions → one PostgreSQL transaction → filtered response → authorized list and timeline refresh.

A guest search ends at a public service projection. It creates no child record. The app exchanges no real SMS, payment, school, health or provider messages. Future AI sees only approved public service facts. Neither the family browser nor the staff browser is the authority for state.

| Planned area | Responsibility | Primary owner |
| --- | --- | --- |
| app public and family | Routes, accessible forms, service result cards and family timeline | A |
| app staff and documentation | Inbox, response screen, judge instructions and later review tools | C |
| components | Shared field errors, evidence labels, progress and consent preview | A and C |
| server/auth and server/domain | Session identity, permissions, transitions, ranking and metric rules | B |
| server/data and database | Durable storage, version checks, isolated synthetic fixtures, migrations | B |
| tests | Service rules, two-session integration and browser acceptance | B, then all |

Keep domain rules independent from page components. Retain one storage adapter and one lockfile. A deployment needs durable database storage and server-only secrets. If the team selects a different host, confirm persistence and session compatibility. Never silently switch to in-memory or browser-only persistence for judge workflows.

## Interface contracts for P0

Paths use :id for a resource identifier. Only server-verified roles have write authority. A submitted service ID is a selection, never proof of scope. The /docs page serves curated public information rather than private repository contents.

| Action | Actor and input | Server result | Guard or recovery |
| --- | --- | --- | --- |
| POST /api/search | Guest or authenticated user. Goal, age, area, needs, optional budget and period. | Public results, reason, cost basis and availability group. | Validate ranges. No private query strings, saved child or analytics payload. |
| GET /api/services/:id | Public service ID | Redacted branch, evidence date, capacity and visit guidance. | Unpublished service returns unavailable. |
| Sign in / sign out | Identity provider session | Validated active profile and safe internal return destination. | No client role override. Clear private views on logout. |
| POST /api/referrals | Family. Service, new need or own case ID, explicit consent, reviewed fields, request ID. | Atomic case, grant, referral and event. Return IDs and version. | Revalidate service and grant. Reject wrong owner, stale data, missing consent or another active attempt. |
| GET /api/cases | Family | Own active and past cases, next responsible party and due time. | No other family records. |
| GET /api/cases/:id | Family | Own timeline and allowed next actions. | Deny foreign case. No staff-only events. |
| GET /api/inbox | Staff | Active recipient-authorized snapshots scoped to profile's branch. | Recheck mandate, evidence, consent, recipient and requested fields. No budget. |
| POST /api/referrals/:id/reply | Staff. Version, request ID and either future visit or decline reason. | One official branch reply, updated case and event. | Require active sent referral for own branch. Deny stale or duplicate changes. |
| POST /api/referrals/:id/revoke | Family. Current referral, version and request ID. | Stop access and reopen choice. | Verify ownership. Do not require the recipient to still be eligible for revocation. |
| POST /api/cases/:id/outcome | Family. Active referral, version, request ID, started or not_started. | Record one receipt or reopen choice. | Must be current offered attempt. Sending or booking is insufficient. |

Invalid fields yield actionable field errors. Require sign-in for private routes. Return an indistinguishable unavailable response for other owners. A version collision prompts refresh. A network error permits retry with the same request ID. Never show success before the write completes.

## Write lifecycle and consistency

1. Authenticate and validate the input. Allowlist fields for the action and recipient. Build the snapshot on the server.
2. In one transaction, check for a previous actor/request ID. For a replay of the same operation and payload, return the permitted prior result, subject to current read permissions. Conflicting reuse is rejected.
3. Lock the relevant rows in a consistent order, check version, ownership and current status, expire old grants where necessary, then apply one legal transition from [ALGORITHMS.md](ALGORITHMS.md).
4. Persist the domain changes and event together or roll back the entire operation. Use database constraints for competing creates. A concurrent loser must not create an orphan case.
5. Refresh authorized projections on the next read. Manual refresh is sufficient for P0. A stale client must be unable to reply after consent is revoked. Public search and private access follow separate caching rules.

## Later workspaces

Worker tasks, verifier evidence, safety reports and exam records use the same policy layer with different scopes. Office review is independent of school intake. Nirbhul binds a paper revision, booking and authorized participants. Provider consent never automatically grants exam or AI access. [DEMO_DATA.md](DEMO_DATA.md) defines repeatable checks, including concurrent responses.
