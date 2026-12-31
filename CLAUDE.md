# Shoman Dana | Project instructions

**Current phase: implementation.** The project owner authorized the build on 31 Dec 2026, 11:23 Asia/Dhaka. New features stop at 4 PM and development ends at 5 PM. Keep these documents and update them in place. Work on a branch and open pull requests. Merging to main and going live are the owner's decisions.

## What the product does

সমান ডানা helps a family find an inclusive service, authorize a referral to a particular provider, recover from refusal and confirm whether the child actually started receiving support. One domain only: Domain B, SDG 10, Target 10.2. PorikkhaSetu is the exam workspace. Nirbhul checks two participants independently against the current office reference.

## Read in this order

1. [README](README.md) for the five-hour board, open decisions and release limits.
2. [PRD](docs/PRD.md) for the working requirements and full 90-feature register.
3. [Feature tracker](docs/FEATURES.md) for IDs, priorities, dependencies and evidence.
4. [Roles](docs/ROLES.md) and [architecture](docs/ARCHITECTURE.md) for boundaries and API contracts.
5. [Database](docs/DATABASE.md) and [algorithms](docs/ALGORITHMS.md) for state, integrity and timing rules.
6. [UI design](docs/UI_DESIGN.md) and [synthetic scenarios](docs/DEMO_DATA.md) for pages and acceptance tests.

## Working agreement

- Preserve the user's edits. Inspect current files before changing anything. Follow the approved product scope and later user corrections. Resolve conflicts explicitly. Do not rebuild the planning set each session.
- Prefer one Next.js App Router and TypeScript project, Tailwind, Zod, PostgreSQL and Supabase Auth if available. This is proposed. No package manager, environment, dependency version, runtime command or deployment exists yet.
- Never invent commands, credentials, passed tests or release commits. Document actual setup and checks only when available. Keep secrets out of the repo and public documentation.
- With build authorization, prioritize the 22 P0 rows. Start with guest discovery and a persisted family-to-A request, then branch response, a new permission for B, family confirmation and school-mediated scribe intake. Use one implementation per shared concept.
- One codebase and three suggested work lanes. A owns family UI, B server/data, C staff UI and release. Work solo in dependency order if necessary. Protect the 5 PM development cutoff and the video hour.
- Do not deploy, submit, use a real provider, spend money, publish credentials or erase data merely because release preparation is listed in a document.

## Hard boundaries

- Search needs no diagnosis, phone or child profile. All initial records are fictional. Label simulation visibly in Bangla. Never present health navigation as diagnosis.
- Derive authority from the verified server session and the exact record. Enforce role, ownership, branch, purpose and consent on each operation. Reject stale or unauthorized replies.
- One case per goal, at most one active referral, one fresh recipient-specific grant per attempt. The previous school cannot see the next attempt. Staff receive only the authorized snapshot.
- Consent must be explicit, revocable and time-limited. No public child records, personal contacts, child-volunteer DMs, or private data in AI prompts, analytics and logs.
- Do not equate an offer with confirmed service, an invitation with approval, an agreement with attendance or a fixture with a working integration.
- Use Bangla first, accessible labels, keyboard order, visible focus, clear status text and responsive mobile layouts. No dead controls or fake counters.

## Definition of done and resumption

For a completed working feature, record its reproducible behavior, allowed and denied actor checks, persistence where relevant and actual verification evidence in FEATURES.md. Keep partially finished items visible with limitations. Label simulated third-party behavior. After an authorized milestone refresh the handoff below with what changed, the last actual checks, remaining failures and the next dependency.

### Handoff

- Build plan: [IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md). One branch and one pull request per phase. The owner tests each phase before the next.
- Phase 1 is merged (pull request 2). Phase 2 is built on `phase-2`: worker, verifier and safety roles, corrections, plans, guide and materials, in `src/server/support.ts`. Setup and test commands are in the README. Status per feature is in FEATURES.md; change it with `python3 scripts/mark.py "evidence" ID ID=in_progress`.
- Phase 3 is built on `phase-3`: exam notices, applications, timetable, travel and the exam office, in `src/server/exams.ts` and `src/domain/exam.ts`. Approved extra minutes are read from the office decision and added only in `finishOf`.
- Phase 4 is built on `phase-4`: scribe login, invitations per paper, office approval, withdrawal, handover and gaps, in `src/server/scribes.ts` and `src/domain/pairing.ts`. A corrected notice or new extra time calls `reopenBookings`, so old answers never count for a new time. Actions share `src/server/change.ts`. `tell` in `src/server/updates.ts` stores messages.
- Phase 5 (Nirbhul) is built on `phase-5` in `src/server/agreements.ts` and `src/domain/agreement.ts`. `getAgreement` reduces the other person's waiting answer to yes or no before it reaches a page. `endAgreements` runs whenever the paper, length or person changes.
- Phase 6 is built on `phase-6`: readiness, centre desk, help, updates and service records in `src/server/day.ts`, results and next steps in `src/server/after.ts`. `centreDesk` strips names, reasons and private notes. Exam X6 is always on the day of the last reset so arrival can be tried.
- Decisions that differ from the proposals above: own session cookies and Neon instead of Supabase, forms use Next.js server actions instead of the listed API paths, Learning D has a staff login, only the Admin (and a nightly job) can reset the demo.
- Raise `SAMPLE_VERSION` in `src/server/seed.ts` when sample data changes, so existing local databases update themselves.
- Phase 7 (release) is on `phase-7`: tests pass on PostgreSQL 16, results and the going-live steps are in [SUBMISSION.md](docs/SUBMISSION.md).
- Live since 31 Dec 2026, 13:12 Dhaka: https://shomandana.vercel.app (Vercel project `shomandana`, Neon database). A merge to `main` redeploys it. Other branches do not deploy, because only Production has a database. Pull request 9 fixed six audit issues and added migration 0007. Next: the video link and the form.
- Google sign-in is built on `google-sign-in` in `src/server/google.ts` with routes under `src/app/api/auth/google`. It asks for `openid` only, always gives the family role and stays hidden without both keys. Browser tests use `e2e/fake-google.mjs` in place of Google.
- Six enhancements H1 to H6 are built on `six-enhancements`: fee help, the family's own page, comparison, saved services with seat news, spoken questions and the area table. Rules, routes and tests are in [ENHANCEMENTS.md](docs/ENHANCEMENTS.md), outside the 90 feature rows. They need migration 0009, which the build applies.
- Nearby scribes and the institution map are built on `nearby-map`: `src/domain/place.ts`, `src/server/places.ts`, `src/components/near.tsx` (position, page memory only) and `branch-map.tsx` (Leaflet). They need migration 0010. Tests must replace OpenStreetMap pictures, never load them.
- The 3D design came with pull request 14: `src/components/stage.tsx`, `scenery.tsx`, `people.tsx` and `public/scene`. The footer with the team name is in `src/app/layout.tsx`. New outside assets must be listed on `/docs`, in the README and in the footer.
- `/map` lists 20 real institutions from `src/app/map/institutions.bd.json` (spec: [MAP_FEATURE.md](docs/MAP_FEATURE.md)). It is static, has no link to the database or to requests, and is the only page with real places.
