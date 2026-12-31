# Implementation tracker

[Requirements](PRD.md) · [Dashboard access](ROLES.md) · [Verification scenarios](DEMO_DATA.md) · [Delivery board](../README.md)

**Live status.** This is the only implementation tracker. A feature is a behavior, not necessarily a new page. Dependencies refer to feature IDs, not external packages. Owner A handles experience, B data and rules, C provider operations and release. Assignments are suggestions. Teams may redistribute them without changing IDs.

| Baseline | P0 | P1 | P2 | Total |
| --- | ---: | ---: | ---: | ---: |
| Child services | 20 | 8 | 2 | 30 |
| Exam and shared | 2 | 49 | 9 | 60 |
| All | 22 | 57 | 11 | 90 |

- Owner A 36, B 29, C 25. Now: 87 working, 2 simulated, 1 in progress, 0 planned, 0 blocked.
- P0 is the five-hour target. P1 and P2 are staged extensions. E56 and E59 are shared foundations. The full admin reset panel E58 is later, while manually prepared sample logins and controlled test setup belong in P0.
- Update a row only after observing evidence. Use `in progress` with gaps for partial work, `working` with a reproducible passing test, `simulated` for a substitute outside action and `blocked` with cause and owner. Working internal behavior on fixtures is possible. Never describe a simulated outside event as real.
- Record evidence as a test ID, result and release or local build reference without credentials. Keep totals synchronized after edits. A hyphen in Needs means no feature prerequisite.

### 1. Find support

| ID | Behavior | Actor | Route | Priority | Owner | Needs | Acceptance check | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S01 | Guest discovery | Guest | `/` | P0 | A | - | Signed-out visitors can view results and details before signing in to send. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S02 | Multiple needs | Guest | `/` | P0 | A | S01 | Selecting picture communication and step-free access keeps both requirements. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S03 | Guided start | Guest | `/` | P1 | A | S02 | A skipped question can be revisited in Bangla or English without erasing choices. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S04 | No diagnosis gate | Guest | `/` | P0 | A | S01 | “Not sure” still permits browsing without a certificate or name. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S05 | Assisted discovery | Worker | `/work` | P1 | C | S27 | A worker helps a learner without a phone search and records no unauthorized referral. | working | tests/support, e2e/phase2: pass 31 Dec |
| S06 | Inclusive schools | Guest | `/` | P0 | A | S02 | A mainstream and specialist programme can both match the same practical need. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S07 | Therapy navigation | Guest | `/services/:id` | P0 | A | S11 | Provider details show visit steps and prevent sending on expired evidence. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S08 | Learning and fee help | Guest | `/` | P0 | A | S01 | A2 and D2 appear in their categories without promising an award. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S09 | Explain a match | Guest | `/` | P0 | A | S13 | Cards explain fit, price, date and unknowns. Editing a criterion clears stale results. A budget gap blocks consent. | working | `tests/journey.test.ts`, `e2e/phase1.spec.ts`, `e2e/audit.spec.ts` S09 passed on local build `ttT-f1M-PdhFYb-QyEiRw` |
| S10 | No-match recovery | Guest | `/` | P0 | A | S02 | Widening an area preserves every essential support and needs user action. | working | tests/journey, e2e/phase1: pass 31 Dec |

### 2. Connect and follow up

| ID | Behavior | Actor | Route | Priority | Owner | Needs | Acceptance check | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S11 | Programme profiles | Guest | `/services/:id` | P0 | B | S01 | Two services in one branch display independent age limits, schedules and fees. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S12 | Evidence checks | Guest | `/services/:id` | P0 | B | S11 | An expired programme check blocks a request even at an approved branch. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S13 | Capacity freshness | Guest | `/` | P0 | B | S12 | An eight-day-old open claim is shown as unknown. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S14 | Visit preparation | Guest | `/services/:id` | P1 | A | S11 | A family can find the checked entrance, route and unknown toilet access. | working | tests/support, e2e/phase2: pass 31 Dec |
| S15 | Corrections | Family | `/services/:id` | P1 | C | S12,S27 | A private fee report reaches a verifier without editing the public price. | working | tests/support, e2e/phase2: pass 31 Dec |
| S16 | Recipient consent | Family | `/apply/:id` | P0 | B | S13,S27 | The server rejects missing consent and saves only the reviewed field set on success. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S17 | Reply queue | Staff | `/inbox` | P0 | C | S16,S26 | A valid branch reply changes the family's timeline exactly once. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S18 | Alternative referral | Family | `/cases/:id` | P0 | B | S17 | After A declines, B sees no request until a new grant under the same case. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S19 | Next action | Family | `/cases` | P0 | A | S17 | The owner and deadline are visible and an overdue request remains unresolved. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S20 | Confirm service | Family | `/cases/:id` | P0 | B | S17 | An offer counts zero starts and a confirmed outcome counts one despite retry. | working | tests/journey, e2e/phase1: pass 31 Dec |

### 3. Keep support accessible

| ID | Behavior | Actor | Route | Priority | Owner | Needs | Acceptance check | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S21 | Support plan | Family | `/plan` | P1 | A | S20 | School and therapy goals retain independent owners, deadlines and grants. | working | tests/support, e2e/phase2: pass 31 Dec |
| S22 | School re-entry | Guest | `/` | P0 | A | S06 | D1 can be found without a phone, permanent address or proof of diagnosis. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S23 | School scribe request | Family | `/apply/:id` | P0 | A | S16 | Only an available school accepting the exam language can receive a future request. The school still decides. | working | `tests/journey.test.ts`, `e2e/phase1.spec.ts`, `e2e/audit.spec.ts` S23 passed on local build `ttT-f1M-PdhFYb-QyEiRw` |
| S24 | Family guidance | Family | `/plan` | P1 | A | S21 | Visit questions and vetted groups appear without a public child profile. | working | tests/support, e2e/phase2: pass 31 Dec |
| S25 | Total cost | Family | `/plan` | P1 | B | S21 | Only confirmed support reduces the estimate and missing costs remain explicit. | working | tests/support, e2e/phase2: pass 31 Dec |
| S26 | Safe contact | Staff | `/inbox` | P0 | C | S27 | Staff respond by structured fields without a minor's phone or direct chat. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S27 | Scope and audit | Staff | `/inbox` | P0 | B | E56 | A staff request outside its branch returns no payload and safe audit metadata. | working | tests/journey, e2e/phase1: pass 31 Dec |
| S28 | Service gaps | Admin | `/admin` | P1 | C | S20 | Repeated attempts count one case and small groups are suppressed. | working | tests/support, e2e/phase2: pass 31 Dec |
| S29 | Bangla assistance | Guest | `/guide` | P2 | B | S12 | The rule-based guide checks evidence for the requested need, offers a human handoff when needed and gives no clinical advice. | simulated | `tests/support.test.ts`, `e2e/phase2.spec.ts`, `e2e/audit.spec.ts` S29 passed on local build `ttT-f1M-PdhFYb-QyEiRw` |
| S30 | Accessible library | Guest | `/resources` | P2 | A | S12 | Only reviewed materials with usage permission can be played or opened. | working | Audio uses the device's own Bangla voice; tests/support, e2e/phase2: pass 31 Dec |

### 4. Exam planning

| ID | Behavior | Actor | Route | Priority | Owner | Needs | Acceptance check | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E01 | Exam discovery | Guest | `/exams` | P1 | A | S01 | Visitors can filter by date, region and cost and revisit a shortlist. Invalid fees show an error and keep the last valid limit. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts`, `e2e/audit.spec.ts` E01 passed on local build `ttT-f1M-PdhFYb-QyEiRw` |
| E02 | Notice provenance | Guest | `/exams/:id` | P1 | C | E01 | A revised deadline shows its source and the superseded deadline is identified. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E03 | Eligibility review | Candidate | `/exams/:id` | P1 | B | E02 | A missing published criterion triggers office review, never a silent pass. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E04 | First action | Candidate | `/exam-home` | P1 | A | E10 | The earliest unresolved exam task displays its owner, due time and help route. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E05 | First exam steps | Candidate | `/entries/:id` | P1 | A | E02 | An accessible checklist retains completed steps with links to the relevant notice. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E06 | Reusable draft | Candidate | `/entries/:id` | P1 | B | E05 | Reuse carries chosen preferences but never a previous term’s approval. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E07 | Document checklist | Candidate | `/entries/:id` | P1 | A | E05 | A missing document has a corrective step without storing an actual ID image. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E08 | Fees and submission | Candidate | `/entries/:id` | P1 | A | E05 | Self-reported payment cannot change the submission state. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E09 | Admit-card review | Candidate | `/entries/:id` | P1 | B | E10 | Differences leave the schedule intact. Every paper must match its current notice for the step to stay complete. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts`, `e2e/audit.spec.ts` E09 passed on local build `ttT-f1M-PdhFYb-QyEiRw` |
| E10 | Exam timetable | Candidate | `/calendar` | P1 | B | E02 | Add, edit and remove a paper while preserving other entries and extra minutes. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |

### 5. Scribes and approval

| ID | Behavior | Actor | Route | Priority | Owner | Needs | Acceptance check | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E11 | Nominations | Candidate | `/entries/:id/support` | P1 | A | E10,S23 | Primary and standby must differ and a candidate can ask staff for assistance. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E12 | Scribe profile | Scribe | `/scribe/profile` | P1 | C | E56 | Skills are visible to reviewers while credentials stay private. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E13 | Availability | Scribe | `/scribe/calendar` | P1 | C | E12 | A blocked time affects matching without exposing why the person is busy. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E14 | Per-paper invite | Scribe | `/scribe/invites` | P1 | C | E11,E13 | Accepting one invitation leaves the next shift pending. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E15 | Attendance interval | Scribe | `/scribe/calendar` | P1 | B | E13,E10 | A standby shift overlapping approved extra time is blocked. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E16 | Explain suggestions | Officer | `/office/review` | P1 | B | E15,E18 | Language, travel and skill reasons accompany a feasible candidate. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E17 | Fair allocation | Officer | `/office/review` | P2 | B | E16 | Two feasible primaries are chosen before spending a scarce slot on backup. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E18 | Rule version | Officer | `/office/review` | P1 | C | E12,E02 | An unknown eligibility rule is routed to review with the authority version. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E19 | Officer decision | Officer | `/office/review` | P1 | C | E14,E15,E18 | Acceptance alone remains pending until an authorized revision-specific decision. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E20 | Practice meeting | Candidate | `/entries/:id/support` | P1 | A | E19 | A supervised exercise offers a private request to change the pairing. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |

### 6. Nirbhul

| ID | Behavior | Actor | Route | Priority | Owner | Needs | Acceptance check | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E21 | Bound invitation | Officer | `/office/review` | P1 | C | E19 | Only the two assigned participants can open a current agreement session. | working | `tests/agreements.test.ts`, `e2e/phase5.spec.ts` |
| E22 | Independent input | Candidate | `/agreements/:id` | P1 | B | E21 | A participant cannot read the other's pending values in the response. | working | `tests/agreements.test.ts`, `e2e/phase5.spec.ts` |
| E23 | Five details | Candidate | `/agreements/:id` | P1 | A | E22 | Date, start, centre, room and meeting point are collected separately. | working | `tests/agreements.test.ts`, `e2e/phase5.spec.ts` |
| E24 | Three-way comparison | Officer | `/office/review` | P1 | B | E23 | Two 14:00 answers against an office time of 10:00 require correction. | working | `tests/agreements.test.ts`, `e2e/phase5.spec.ts` |
| E25 | Named mismatch | Candidate | `/agreements/:id` | P1 | A | E24 | A closed round describes each discrepancy in words alongside the office value. | working | `tests/agreements.test.ts`, `e2e/phase5.spec.ts` |
| E26 | Targeted correction | Candidate | `/agreements/:id` | P1 | B | E25 | Only disputed values reopen for the same office revision. | working | `tests/agreements.test.ts`, `e2e/phase5.spec.ts` |
| E27 | Two confirmations | Scribe | `/agreements/:id` | P1 | B | E26 | Two clicks by one person cannot complete the agreement. | working | `tests/agreements.test.ts`, `e2e/phase5.spec.ts` |
| E28 | Recheck changes | Officer | `/office/review` | P1 | B | E27 | Changing the participant or room invalidates prior confirmations. | working | `tests/agreements.test.ts`, `e2e/phase5.spec.ts` |
| E29 | Picture mode | Candidate | `/agreements/:id` | P2 | A | E23 | Every icon has an accessible label and equivalent number or text option. | working | `e2e/phase5.spec.ts` for pictures and text. Read aloud needs a Bangla voice on the device; not tried with a screen reader by a person |
| E30 | Agreement receipt | Candidate | `/agreements/:id/receipt` | P2 | A | E27 | A dated printable copy distinguishes stale versions and offers exit. | working | `tests/agreements.test.ts`, `e2e/phase5.spec.ts` |

### 7. Exam day

| ID | Behavior | Actor | Route | Priority | Owner | Needs | Acceptance check | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E31 | Readiness | Candidate | `/entries/:id/day` | P1 | B | E19,E27 | A missing approval explains the risk and readiness does not imply arrival. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |
| E32 | Seven-day queue | Officer | `/office/review` | P1 | C | E31 | This week's unresolved approvals, backups and centre dispatches are visible. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |
| E33 | Accommodations | Candidate | `/entries/:id/support` | P1 | A | E10 | Approval for seating does not imply approval for written instructions. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E34 | Centre access | Candidate | `/entries/:id/day` | P1 | C | E10 | An unverified path is labelled unknown next to verified gate directions. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E35 | Rehearsal | Candidate | `/entries/:id/day` | P2 | A | E34 | The learner can rehearse a changed room with accessible directions. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |
| E36 | Single withdrawal | Scribe | `/scribe/invites` | P1 | C | E14 | Withdrawal frees only one shift and alerts the relevant office. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E37 | Standby handover | Officer | `/office/review` | P1 | B | E36,E19,E28 | An unapproved backup cannot become active after withdrawal. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E38 | Meeting assistance | Candidate | `/help` | P1 | A | E31 | Repeated help requests for the same open issue return one case. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |
| E39 | No backup | Officer | `/office/review` | P1 | C | E38 | An unresolved gap names an officer and next update without cancelling the exam. | working | `tests/scribes.test.ts`, `e2e/phase4.spec.ts` |
| E40 | Check-in | Centre | `/centre` | P1 | C | E31 | Verified attendance is recorded separately from the open help issue. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |

### 8. Journey and cost

| ID | Behavior | Actor | Route | Priority | Owner | Needs | Acceptance check | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E41 | Timetable clash | Candidate | `/calendar` | P1 | B | E10 | Extra time is included once when comparing adjacent papers. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E42 | Public travel calculator | Guest | `/journey` | P1 | B | S01 | A signed-out visitor sees five minutes remaining in the 90-minute example. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E43 | Budget gap | Candidate | `/journey` | P1 | B | E42 | BDT 620 against BDT 500 shows a BDT 120 shortfall. Invalid amounts block the estimate and saving. Missing costs leave the balance unknown. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts`, `e2e/audit.spec.ts` E43 passed on local build `ttT-f1M-PdhFYb-QyEiRw` |
| E44 | Travel choices | Candidate | `/journey` | P1 | A | E43 | A second route can be compared without removing an exam. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E45 | Notice diff | Officer | `/office/review` | P1 | C | E02 | Changed fields show old and new values with the original source. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E46 | Recalculation | Candidate | `/calendar` | P1 | B | E41,E45 | A revised paper rechecks adjacent journeys without invalidating unrelated exams. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E47 | In-app updates | Candidate | `/updates` | P1 | A | E14 | An invitation and a withdrawal have distinct read states. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |
| E48 | Arrival notice | Candidate | `/updates` | P2 | C | E40 | A simulated notice needs consent and omits location and support details. | simulated | `tests/day.test.ts`, `e2e/phase6.spec.ts`. The message is shown inside the app and labelled as a sample. Nothing is sent |
| E49 | Printable plan | Candidate | `/calendar/print` | P1 | A | E10 | The date, office and meeting point appear with a freshness warning. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |
| E50 | Vetted travel | Candidate | `/journey` | P2 | C | E42 | Unreviewed lodging is excluded and no private route is published. | working | `tests/exams.test.ts`, `e2e/phase3.spec.ts` |

### 9. After the exam and shared services

| ID | Behavior | Actor | Route | Priority | Owner | Needs | Acceptance check | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E51 | Results | Candidate | `/results` | P1 | A | E02 | A private self-reported result is labelled separately from an authority link. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |
| E52 | Review routes | Candidate | `/results` | P1 | C | E51 | A result challenge and a missed-support complaint open different processes. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |
| E53 | Next step | Candidate | `/next` | P1 | A | E51 | A future interview reminder preserves the earlier term's history. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |
| E54 | Service history | Scribe | `/scribe/profile` | P2 | C | E40 | An accepted assignment alone cannot generate service credit. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |
| E55 | Shortage reporting | Officer | `/office/review` | P2 | C | E40 | Demand, confirmed coverage and attendance have separate privacy-safe totals. | working | `tests/day.test.ts`, `e2e/phase6.spec.ts` |
| E56 | Accessible role access | Family | `/login` | P0 | B | - | Keyboard sign-in reaches an authorized workspace and a changed URL confers no access. | working | tests/journey, e2e/phase1: pass 31 Dec |
| E57 | Display preferences | Family | `/settings` | P1 | A | E56 | Larger text and language choices persist without clipping action labels. | working | tests/journey, e2e/phase1: pass 31 Dec |
| E58 | Isolated demo management | Admin | `/admin` | P1 | C | E56 | Reset touches only selected fictional data and requires explicit authorization. | working | tests/support, e2e/phase2: pass 31 Dec |
| E59 | History and documentation | Staff | `/docs` | P0 | C | S27 | A tester can reproduce the core workflow with disclosed limits and audit events. | working | tests/journey, e2e/phase1: pass 31 Dec |
| E60 | Assisted input | Candidate | `/settings` | P2 | B | E57 | An extracted schedule remains a draft until explicitly reviewed by the user. | in progress | `tests/day.test.ts`, `e2e/phase6.spec.ts` for pasted text, which stays a draft until checked. Photos, voice, offline reading, sign language and real notices are only planned, and `/settings` says so |
