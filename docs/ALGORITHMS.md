# Decisions and state transitions

[Logical model](DATABASE.md) · [Who may act](ROLES.md) · [Worked tests](DEMO_DATA.md)

All thresholds below are proposed prototype rules. They are not asserted legal or clinical rules. Use a controlled clock for tests and Asia/Dhaka for presentation.

## 1. Discovery and eligibility

1. Parse Bangla or English digits. Validate inclusive age 0–17, category, broad area, practical support codes, optional nonnegative budget and its period. No diagnosis required.
2. Select published programmes in the chosen category, age range and allowed areas. Drop any explicitly missing essential support and the previous failed service for this case. Only widen areas on an explicit family choice.
3. An essential need absent from both supports and missing is unknown. An unknown fee is distinct from zero. If a budget is supplied, unknown fees or incompatible periods prevent a confident fit. Do not sum monthly and one-time costs.
4. Require verified identity, active branch mandate, latest valid service check, correct scope and fresh open capacity to send. A date-based approval is valid through that local date unless suspended. A capacity check more than seven days old becomes unknown. A newer suspension overrides an older approval.
5. Group results as “এখন আবেদন”, “আগে জেনে নিন” or unavailable with the specific reason. Above-budget services show the gap. Never relax a requirement silently. A suspended service cannot receive even with consent.
6. Within each group sort preferred area first, then comparable known fees ascending, then most recent reliable information, then stable service ID. Show the reasons. No ranking based on a diagnosis or identity.

**Example.** At age eight in Savar, A1 at 300 and B1 at 450 both meet picture communication and a monthly limit of 500. At 400, B1 is 50 over. If both fail, a family may widen the area while retaining every selected support. C1 does not appear as an education result.

## 2. Cases, consent and recovery

| Trigger | Authorized actor and conditions | Referral transition | Case result |
| --- | --- | --- | --- |
| First send | Family approves exact fields, eligible service and recipient | Create sent with new grant | New waiting case |
| Visit proposal | Staff of recipient branch, active grant and future time | sent → offered | waiting → visit |
| Cannot assist | Same Staff, valid reason | sent → declined | waiting → needs_option |
| Consent withdrawn | Owning Family | sent or offered → revoked | waiting or visit → needs_option |
| Authority lost or permission expires | System on authorized read projection or transaction, under server policy | sent or offered → expired | waiting or visit → needs_option |
| Confirm actual start | Owning Family references current offer | offered → received | visit → started and set started_at once |
| More help needed | Owning Family references current offer | offered → unmet | visit → needs_option |
| New recipient | Owning Family approves newly reviewed grant | New sent record, old record stays closed | needs_option → waiting on same case |

- Initial write saves case, grant, referral and event atomically. A retry with identical actor, request ID, subject and input returns the same permitted outcome. A different payload with that ID conflicts. Use row version checks and uniqueness to reject stale or competing writes.
- Sender selects the fields. Server allowlists them and verifies the exact service and branch. Re-consent on changes. No automatic broadcast or prior provider notes. If declined as full, close that programme for new requests only. Capacity alone does not revoke an existing authorized visit.
- After 48 hours without reply show an overdue warning, not a rejection. Consent ends at 30 days from grant or earlier withdrawal. Access stops at expiry even before maintenance runs. Close any expired active attempt under lock before replacement.
- Family confirmation is required. No reply stays unknown. A closed success cannot accept another active attempt. A separate need creates a separate case.

## 3. Exam and scribe decisions

- Intake via B2 requires a future local date and a supported writing language. A school receipt means only that a request was received. Office processing is a separate authorized workflow.
- Build each interval from reporting to scheduled finish plus authorized extra minutes. Use half-open intervals. Overlap exists when each starts before the other ends. Require time for inter-centre travel. A duty ending at 11:30 cannot precede a report at 11:20. A new 11:30 duty at another centre still needs travel time.
- Filter current eligibility evidence, language, skills, candidate preferences, availability and conflicts for both primary and standby. Unknown eligibility goes to the Officer. For one common shift, maximize feasible primary pairings, then allocate remaining backups. A flexible volunteer can cover Y when another can cover only X. Always preserve candidate choice and human approval.
- Invitation → accepted or declined by Scribe. Accepted → approved, returned or declined by Officer against the current version. Readiness requires an active approved primary, valid time and agreement when required. If no request show “Not requested”. If no viable person show “No scribe”. Otherwise list unmet conditions as “At risk”. Centre alone verifies physical arrival.
- Withdrawal affects only that shift. Recheck backup eligibility, officer approval, candidate choice and the new agreement before activation. Missing at the meeting opens one help issue with owner and next update. It never cancels an exam.

## 4. Nirbhul and changes

Bind a private session to the current paper revision, booking and two participants. Normalize date, time and canonical centre, room and meeting point. Hide each side's answer until both submit. Require equality across both answers and the office reference for each field. Missing reference goes to review. Both choosing 14:00 against 10:00 is a mismatch.

Reopen disputed fields only within the same revision. Preserve correct values, remove old confirmations, and require two distinct participants to confirm. A participant or paper change closes the obsolete session. Preserve other papers. Recheck affected bookings, travel neighbours and print versions.

## 5. Travel, cost and impact

- Slack in minutes = next report − actual prior finish − travel − delay allowance − rest. Prior finish includes granted extra minutes once. Use full local dates. For 90 available and 60 + 15 + 10 needed, 5 remain. A negative number reports the shortfall. Do not claim a journey is safe.
- Shortfall = maximum of zero and the sum of distinct costs minus confirmed aid and available funds. BDT 620 less 500 leaves 120. Flag unknown items and never count a pending award.
- Use one case per goal. Count a confirmed immediate start once, regardless of attempts. For the 30-day rate, include cases opened at least 30 days before measurement. Count those with started_at within 30 days of opening. Four of ten equals 40%. An empty denominator displays “এখনও পর্যাপ্ত তথ্য নেই”. Distinguish unknown from failure and hide small-group results in any public report.

## 6. Future Bangla guide

Accept reviewed text or an editable voice transcript. Exclude personal child details. Retrieve only approved current public service records using the same discovery constraints. Display supporting record, review date and unknowns. Contradictory or expired sources require human help. A rule-based prototype must be labelled simulated AI. The guide cannot diagnose, approve, commit money, submit or grant consent.
