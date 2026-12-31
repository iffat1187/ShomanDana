# Roles and access boundaries

[PRD](PRD.md) · [Interfaces](ARCHITECTURE.md) · [Page design](UI_DESIGN.md) · [Authorization tests](DEMO_DATA.md)

One verified session identifies an account. Sign-in with Google can only open a Family account. The database refuses any other role for it, and every other role keeps its demo password login. Derive its role and current scope on the server. Reject access by default. The reader of a public page need not create a child account. In the five-hour build only Family and Staff need logins. Use separate Staff accounts for A and B. All other dedicated dashboards are planned extensions.

| Actor | Landing and first action | Permitted reads and writes | Deny and verify |
| --- | --- | --- | --- |
| Guest | / · find a service | Browse public service summaries and /docs. Later use public exam notices and travel calculator. | A direct case URL never returns a private record. |
| Family | /cases · resolve next action | Own case, timeline, consents and scoped responses. Create, revoke, choose a replacement and confirm actual support. | Family F2 cannot view or mutate F1's case, even with its exact ID. |
| Staff | /inbox · answer pending requests | Active branch referrals only. View granted snapshot. Offer visit or decline once. | Staff B cannot read A's request, family budget or old referrals. |
| Worker | /work · check due tasks | Assigned case and permitted purpose only. Help with a support plan or record an authorized follow-up. | Assignment expiry blocks access. No authority to grant consent by default. |
| Verifier | /review · check evidence | Organization, branch mandate, service evidence and correction reports. Record an independent review. | A verifier affiliated with the applicant cannot approve it. No private case history. |
| Safety | /safety · triage assigned incidents | Only assigned safety records and minimum supporting context. Log action or resolution. | Another officer's report is unavailable. No public comments. |
| Admin | /admin · manage scope | Assign reviewed roles, maintain demo configuration and see suppressed aggregates. | Cannot inspect child files by default, grant self a higher role or approve own service. |
| Candidate | /exam-home · view next requirement | Own entry, choices, accommodations, responses and help issues. Choose or request change. | Cannot read the other participant's unsubmitted answers or assign official approval. |
| Scribe | /scribe/invites · accept or decline | Own profile, availability and assigned shifts. Answer assigned agreements and withdraw one shift. | Cannot access candidate contacts, approve a booking or inspect other scribes' calendars. |
| Officer | /office/review · resolve decisions | Assigned exam scope. Review eligibility, approve or return nominations, coordinate standby and handle gaps. | No power to approve out-of-scope exams or sign on behalf of a participant. |
| Centre | /centre · record arrival | Current authorized centre and shift roster. Confirm physical check-in and report incidents. | Reject an entry from another centre and any attempt to change an office decision. |

## What each participant receives

- Guest sees a programme's public facts, not supporting certificates, contacts of individuals or case counts for small groups.
- The Family account represents a responsible adult in this prototype. A child can participate in choosing a goal. Self-declared responsibility is insufficient for real deployment. A future assisted submission needs a verified basis, appropriate review and the child's views. If unavailable, provide public navigation only.
- Staff receive a referral reference, service, age band, approved practical supports, reply due time and the exam date and language only for an approved scribe request. The Family timeline filters internal events. It never exposes private staff notes.
- A Family and a Candidate may later share an account with separately scoped memberships. Being a guardian does not automatically grant access to every candidate record. For the prototype there is one active role per login. Never trust an actor supplied in a form, URL or browser state.

## Enforcement and failure behavior

1. Check active session and server-assigned profile. Missing login returns a sign-in requirement. Inactive account or wrong role cannot perform the action.
2. Check the exact object's owner, branch, assignment or participant list and purpose. Reject other people's identifiers using a generic unavailable response. Avoid confirming whether another user's record exists.
3. Re-evaluate time limits, mandate, withdrawal and version for every read and write. Filter fields server-side. When a role changes, invalidate old privileges immediately and discard previously cached private views on refresh or sign-out.
4. Store minimal event metadata for authorized changes. For denied requests record only safe operational metadata, never the submitted private payload. A private report goes to the assigned Safety role, not to the reported party.
5. After withdrawal, the service cannot reopen the shared snapshot. The family retains a minimal account of the action. Avoid public links or persistent caches for private views.

The review cases in [DEMO_DATA.md](DEMO_DATA.md) specify observable denials. Institutions, mandates and safety procedures must be reviewed before using real information.
