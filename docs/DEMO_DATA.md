# Synthetic scenarios and acceptance tests

[Decision rules](ALGORITHMS.md) · [Feature status](FEATURES.md) · [Scope](ROLES.md)

Planning specification only. No records exist and no tests have run. Use “কাল্পনিক তথ্য • বাস্তব প্রতিষ্ঠানে পাঠানো হচ্ছে না”. All entities, prices, claims and approvals are fictional. Savar is the geographical setting only. These labels do not represent real providers or licences.

## Fixed scenario clock and accounts

Let T be the test start in Asia/Dhaka. Use relative days for freshness and future exam dates. Make a separate fixture set per run. Start with no applications, no shared contact information and no actual credentials. Create test logins during a future authorized build only.

| Alias | Role and scope | Purpose |
| --- | --- | --- |
| F1 | Family of Meena, age 8, Savar | Uses pictures, monthly limit BDT 500. No diagnosis or phone. |
| F2 | Unrelated Family | Check cross-family denial and submit a separate school-mediated exam request. |
| SA | Staff, A branch only | Receive A1, initially open, then decline as full. |
| SB | Staff, B branch only | Receive the new B1 request and offer a visit. |
| W1, V1, Z1, M1 | Worker, Verifier, Safety, Admin respectively | Later scoped tasks, evidence review, assigned report and aggregate oversight. |
| K1, R1, R2, O1, H1 | Candidate, two Scribes, Officer, Centre respectively | Later office scenarios. None gains unrelated child-service access. |

## Four organizations, four branches, eight programmes

Assume all four fictional identities and branch mandates verified for this scenario through T+60 days. Default programme evidence verified at T−1 day and valid through T+30, capacity checked at T−1 day. Explicit exceptions override defaults. Contact is an institutional help desk, never a personal address.

| Branch | Service and kind | Eligibility and support | BDT and period | Initial condition |
| --- | --- | --- | --- | --- |
| A · School A | A1 · education | 6–12, picture communication, morning inclusive class | 300/month | Open. SA later reports full for A1 only. |
| A · School A | A2 · materials | 6–16, Braille books, weekday collection | Unknown, once | Reported open at T−8 days. Treat as unknown. |
| B · School B | B1 · education | 6–10, picture communication, afternoon specialist class | 450/month | Open. Transport unknown. |
| B · School B | B2 · scribe | 10–17, Bangla writing, school exam desk | 0, once | Open. Requires future date and language. |
| C · Rehab C | C1 · therapy | 3–12, communication support, by appointment | Unknown, once | Evidence expired at T−1 day. No send. |
| C · Rehab C | C2 · therapy | 5–17, mobility support, step-free access unknown | 150, once | Waitlist. No send. |
| D · Learning D | D1 · reentry | 6–17, flexible classes for returning learners | 0/month | Open. Public visit instructions without a phone. |
| D · Learning D | D2 · fee_help | 6–17, educational fee assistance enquiry | 0, once | Open. Free enquiry does not guarantee an award. |

All branches use area Savar. English and Bangla service labels can be displayed. B2 writing language is Bangla only. Mark other unmentioned access needs unknown. For the explicit missing-support negative test, create a separate synthetic test variant of A1 with stairs and no step-free route.

## Walkthrough for a future recording

1. F1 searches without identification. A1 and B1 match. The page explains age, cost and picture support.
2. After sign-in F1 previews A1 and grants G1. Case C-M opens, referral RF-A is sent. SB sees nothing. SA sees an age band and selected support only.
3. SA declines RF-A as full. C-M becomes needs_option. A1 closes for new requests. A2 does not change. B1 is a choice, not an automatic forward.
4. F1 previews B1 and grants G2. Create RF-B under C-M. SB cannot read RF-A or the family budget. SA cannot read RF-B.
5. SB offers T+2 days. Counts are one case, two attempts, zero starts. At T+2 days F1 confirms class started. Start count becomes one. The 30-day rate is unavailable until a cohort matures.

## Future exam fixtures

K1 is a separate fictional 15-year-old candidate, never Meena's age-eight record. Paper P1 at T+7 days reports at 09:30, starts at 10:00 and finishes at 11:00 plus 30 approved minutes. Centre North, room 12, reception. R1 has another committed duty beginning 11:20. R2 is available through noon. An accepted invitation awaits O1's independent review. H1 may check in only Centre North.

For Nirbhul use an independently approved R2 pairing. Both people initially enter 14:00 against the 10:00 office record. After correction, update the room from 12 to 15 in a new paper revision. A separate travel calculation uses actual finish 12:00, next report 13:30, 60 travel, 15 delay and 10 rest minutes. This is not the P1 timetable.

## Planned checks

Each row specifies Given, When and Then. Use an independent baseline unless the prior step of the walkthrough is stated. The owner executes the test during the build. Unavailable later modules remain unrun.

| ID | Owner · feature | Given and action | Expected observation | Result |
| --- | --- | --- | --- | --- |
| T01 | A · S01–S06, S09 | Guest enters F1 facts with Bangla digits. | A1 then B1, no account or diagnosis required. | Passed locally, `tests/journey.test.ts` and `e2e/phase1.spec.ts` |
| T02 | A · S08–S10 | Set monthly limit 400, then 0. Compare A2 and D1 in their respective categories. | B1 is 50 over. Zero is preserved. Unknown is not free. | Passed locally, `tests/journey.test.ts` |
| T03 | B · S11–S13 | Inspect A2, C1 and C2 and attempt a send. | Stale capacity, expired evidence and waitlist each block sending. | Passed locally, `tests/journey.test.ts` |
| T04 | B · S16 | Submit unchecked, then submit identical checked request twice. | No unauthorized record, then one active referral, grant and case. | Passed locally, `tests/journey.test.ts` and `e2e/phase1.spec.ts` |
| T05 | B · S26–S27, E56 | Sign in as F2 and SB before G2. Request F1 and A records directly. | No disclosure or mutation. SA sees only approved fields. | Passed locally, `tests/journey.test.ts` and `e2e/phase1.spec.ts` |
| T06 | C · S17–S18 | Decline A1, inspect SB inbox, grant G2, inspect again. | No B record before new consent. Two attempts under one case afterward. | Passed locally, `tests/journey.test.ts` and `e2e/phase1.spec.ts` |
| T07 | C · S16–S17 | F1 withdraws while SA has an old form open. Try reply. | Reply rejected. Refresh removes snapshot. | Passed locally, `tests/journey.test.ts` |
| T08 | B · S20 | Offer visit, then confirm once and retry. | Zero starts at offer, one on confirmation and still one after retry. | Passed locally, `tests/journey.test.ts` and `e2e/phase1.spec.ts` |
| T09 | A · S23 | F2 enters age 15 at B2, tries past date or blank language, then T+7 and Bangla. | Invalid attempts blocked. SB receives one enquiry with no official approval. | Passed locally, `tests/journey.test.ts` and `e2e/phase1.spec.ts` |
| T10 | A · E56–E57 | Follow core flow at 360px, at 200% zoom and by keyboard and screen reader. | Focus and status understandable. No lost action or horizontal page overflow. | Passed for 360px, 200% text and keyboard, `e2e/phase1.spec.ts` and `e2e/release.spec.ts`. Screen reader by a person: not run |
| T11 | C · E59 | Reload separate staff and family sessions, sign out, sign back in. | Current data persist and previous account's private view clears. | Passed locally, `e2e/release.spec.ts` |
| T12 | B · S17 | Race two different replies with same original version. | One reply wins and the other must refresh. | Passed locally, `tests/journey.test.ts` |
| T13 | B · S19 | Advance to T+49 hours, then T+30 days after grant. | First overdue only, then expired with no access or success. | Passed locally, `tests/journey.test.ts` |
| T14 | A · S10 | Require unsupported step-free route on A1 variant and unknown on B1. | No confirmed fit. Widening area retains all requirements. | Passed locally, `tests/journey.test.ts` |
| T15 | C · S05, S22 | Guest without phone finds D1. W1 has no assignment. | Public institutional help is available. W1 cannot submit for the child. | Passed locally, `tests/support.test.ts` and `e2e/phase2.spec.ts` |
| T16 | B · E15–E19 | Compare P1 with R1 and R2. Accept R2 without officer action. | R1 blocked by overlap. R2 pending approval. | Passed locally, `tests/scribes.test.ts` and `e2e/phase4.spec.ts` |
| T17 | C · E21–E28 | Submit only one 14:00 answer, then both and correct. Change room revision. | Pending values hidden. Shared mistake caught. Two confirmations expire after change. | Passed locally, `tests/agreements.test.ts` and `e2e/phase5.spec.ts` |
| T18 | B · E41–E43 | Use the travel example and 620 cost with 500 funds. | Five minutes remain and BDT 120 is missing. | Passed locally, `tests/exams.test.ts` and `e2e/phase3.spec.ts` |
| T19 | C · E36–E40 | Withdraw a scribe for one shift without an approved replacement. | Other shifts remain and the gap goes to O1. No automatic handover. | Passed locally, `tests/scribes.test.ts` and `e2e/phase4.spec.ts` |
| T20 | B · S20, S28 | Compare a same-day case with a separate cohort of ten mature cases and four timely starts. | First rate unavailable. Second is 40%, irrespective of repeat attempts. | Passed locally, `tests/support.test.ts` and `tests/rules.test.ts` |
| T21 | C · S12, S27 | Change a staff assignment or suspend branch authority while inbox is open. | Next read and write lose access. Old page cannot reply. | Passed locally, `tests/journey.test.ts` |

## Test isolation

Before any future reset, verify the database is isolated, disposable and labelled synthetic. Restrict reset to a trusted operator and the current fixture set. Restore original availability, clear only test-dependent grants, requests and outcomes, and verify the two school inboxes start empty. Never expose global reset publicly. No outside messages, official submissions or model calls are necessary.
