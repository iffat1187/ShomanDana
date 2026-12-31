# Page contracts and visual design

[Access matrix](ROLES.md) · [Requirements](PRD.md) · [Feature tracker](FEATURES.md)

**সমান ডানা** · প্রতি শিশুর শিক্ষা, সেবা ও সুযোগ এক ঠিকানায়।

Lead with the next useful action. Use functional needs in the interface, never labels that demand a diagnosis. All examples use synthetic data. Display **কাল্পনিক তথ্য • বাস্তব প্রতিষ্ঠানে পাঠানো হচ্ছে না** on every screen, including sign-in, print and documentation.

## Visual language

- The purpose comes first: open doors, ramps, the yellow tactile path and the children. Bangladesh is the background, in light and dark. Pale paddy green #EEF6EC background, deep river green #0F6B5C for primary actions with white labels, brick orange and evening gold in the views. The dark theme uses #10201F with mint #9FDCC6. Tokens are in `src/app/globals.css`. Use readable text alongside every status icon. Check actual contrast against [WCAG 2.2](https://www.w3.org/TR/WCAG22/) during implementation.
- Every page opens with a full-width view of a place the family is trying to reach (school, therapy centre, exam centre, library or help desk) and closes with all five people on the tactile path above the footer. One-column pages get a view beside them through `Beside`. The views are pictures in `public/places` (day and night), rendered in Blender for this project: skies from Poly Haven (CC0), brick, timber and lawn photographs from the three.js examples (MIT repository), trees from Babylon.js assets (CC BY 4.0). `src/components/scenery.tsx` places them.
- Headings use Baloo Da 2, body text uses Hind Siliguri, with Nirmala UI and sans-serif fallbacks. Body 16–18px with generous 1.6 line height. Avoid clipping tall Bengali glyphs and support 200% zoom. Allow বাংলা and English digits. Use explicit local dates, times and BDT fee periods.
- The home page plays two 3D scenes from `public/scene` (three.js and Microsoft Rocketbox people, both MIT, licences in `public/scene/vendor`). A still picture stays when 3D cannot run. Every other page uses pictures of the same people from `public/people` through `PageHead` and `KindPicture`.
- Space components on an 8px rhythm. Keep one primary action per panel, comfortable 44px touch targets and consistent 12px rounding. Use a single-column mobile layout and no sticky control covering focus. Avoid irrelevant charts or mascots.
- Begin with a skip link, logical headings and visible focus. Put native labels above inputs, link errors to fields, keep keyboard order logical and announce updated result counts or replies to screen readers. No color-only cues, voice-only actions, automatic carousels or mandatory maps.
- Loading preserves layout and disables duplicate sends. On network failure show “আবার চেষ্টা করুন” and retain the reviewed draft. Distinguish no records, service unavailable, expired login, denied access and stale content. Never cache a child's private details for another login.

## Eight core pages

| Page and actor | Headline, content order and main action | Data and recovery | Mobile and relevant IDs |
| --- | --- | --- | --- |
| / · Guest | “কী সাহায্য দরকার?” → category → area and age → essential needs → optional budget and period → “সেবা খুঁজুন”. Six categories cover education, therapy, school re-entry, materials, fee help and scribes. | Search projection. Cards show branch, cost, match reasons and evidence date. “মিল পাওয়া যায়নি” offers area change without removing supports. | Filters above stacked results. S01–S04, S06, S08–S10, S13, S22 |
| /services/:id · Guest | “সেবার বিস্তারিত” → scope → fee → schedule → access → source and date → “এই সেবায় অনুরোধ করুন”. | Service details. Show why blocked and “অন্য সেবা দেখুন”. Continue through sign-in or to the consent page. | Linear facts and text directions. S07, S11–S15 |
| /login · Family or Staff | “প্রবেশ করুন” → sample account help → name → password → reveal control → submit. | Session derives role. A failure stays on this form without revealing more account data. Return to eligible service or authorized dashboard. | Single form, error focus, no role override. E56 |
| /apply/:id · Family | “কী তথ্য যাবে?” → branch, purpose, age band, shared needs, omitted fields, expiry → unchecked agreement → “সম্মতি দিয়ে পাঠান”. B2 also needs future date and language. | Current eligibility and case. Changed service requires a new review. Invalid dates have inline errors. Successful send opens the case. | Recipient above the action. No hidden consent. S16, S23 |
| /cases · Family | “আমার অনুরোধ” → attention needed → upcoming → closed. Each row names next actor and deadline. | Own cases only. Empty view links back to search. Open the selected case. | One item per goal and next action. S19 |
| /cases/:id · Family | “এখন কী করবেন?” → status → next action → timeline → permission controls. “অন্য প্রতিষ্ঠান বাছুন”, “অনুমতি তুলে নিন”, “সেবা পেয়েছি” or “এখনও পাইনি” by state. | Own case and event history. Explain effects before revocation. Refresh a changed version. Reuse private criteria only after review. | Vertical timeline with date and text. S18, S20 |
| /inbox · Staff | “অনুরোধের তালিকা” → due queue → permitted fields → “সাক্ষাতের সময় দিন” or “সহায়তা সম্ভব নয়”. Require time or reason. | Branch inbox. Hide withdrawn items. On stale reply, refresh without leaking data. | Open selected detail after list. Return focus to row. S17, S26, S27 |
| /docs · public | “যেভাবে পরীক্ষা করবেন” → scenario → safe sample logins when ready → 3-step verification → disclosures and limits. | Only curated public release notes. Pending fields remain explicitly pending until tested. | Jump links, readable account blocks. E59 |

## Text layout sketches

| Screen | Desktop reading order | Mobile reading order |
| --- | --- | --- |
| Search | Brand and account navigation. Left column has filters. Right column has count, explanation and results. | Brand, question, filter summary, edit control, count, result cards, help. |
| Family timeline | Left column has active action and due date. Right column has history and permission panel. | Current action, recipient, permissions, chronological events, back to cases. |
| Branch inbox | Queue at left. Selected request and reply form at right. | Queue first. One selected item opens below with a return control. |

## Additional workspaces

Use the same headings, readable mobile list and focused detail template. Validate every change on the server. For empty workspaces show an appropriate next step or “এখন কোনো কাজ নেই”. On stale access close details, return to the scoped queue and explain the change without displaying protected data.

| Route | Actor | Primary action and boundary | IDs |
| --- | --- | --- | --- |
| `/work` | Worker | Review assigned calls, unresolved needs and verified authority. Keep unauthorized actions locked. | S05 |
| `/plan` | Family | Set goals, review separate tasks, visit questions and known costs. Unknown costs keep totals provisional. | S21, S24, S25 |
| `/review` | Verifier | Compare mandate, scope, expiry and reported inaccuracies. Recuse on affiliation. | S12, S15 |
| `/safety` | Safety | Open assigned incidents only. Add restricted resolution and route urgent reviews safely. | S26, S27 |
| `/admin` | Admin | Manage scoped roles, aggregate service gaps and isolated demo maintenance. Hide small groups. | S28, E58 |
| `/guide` | Guest | Type or review Bangla questions. Show sources, dates and human help when facts conflict. | S29 |
| `/resources` | Guest | Filter materials by reading format. Hide expired or unlicensed resources. | S30 |
| `/exams` | Guest | Filter notices by region, fee and date. Retain shortlist and distinguish expired notices. | E01 |
| `/exams/:id` | Guest or Candidate | Read source and revision. Check published criteria and ask office about uncertainty. | E02, E03 |
| `/exam-home` | Candidate | Display unresolved tasks by deadline with owner, help and a link to the next action. | E04 |
| `/entries/:id` | Candidate | Review checklist, missing items, self-reported fees, notices and admit-card differences. | E05, E06, E07, E08, E09 |
| `/calendar` | Candidate | Manage papers and recheck adjacent dates and travel on revision. | E10, E41, E46 |
| `/entries/:id/support` | Candidate | Choose primary and standby, practice or request accommodations. Show distinct decision states. | E11, E20, E33 |
| `/scribe/profile` | Scribe | Maintain verified skills and view completed service history. Hide evidence from others. | E12, E54 |
| `/scribe/calendar` | Scribe | Review availability, clashes and commute gaps. Show busy reasons only to owner. | E13, E15 |
| `/scribe/invites` | Scribe | Review the full shift and respond per paper. Withdrawal needs a specific shift. | E14, E36 |
| `/office/review` | Officer | Prioritize unassigned papers, check evidence and approvals, compare revisions and manage recovery. | E16, E17, E18, E19, E21, E24, E28, E32, E37, E39, E45, E55 |
| `/agreements/:id` | Candidate or Scribe | Send answers independently, correct flagged fields and separately confirm. No early reveal. | E22, E23, E25, E26, E27, E29 |
| `/agreements/:id/receipt` | Candidate or Scribe | Read a dated printable agreement. Mark a superseded version and offer a way to leave. | E30 |
| `/entries/:id/day` | Candidate | Show readiness, access route, rehearsal, meeting point and missing-support action. | E31, E34, E35 |
| `/help` | Candidate | Open one staffed assistance request and see next contact. No volunteer DMs. | E38 |
| `/centre` | Centre | Check current roster, unresolved access and verified arrival. Block other centres. | E40 |
| `/journey` | Guest or Candidate | Compare slack and cost. Only signed-in candidates can link a plan to entries. | E42, E43, E44, E50 |
| `/updates` | Candidate | Read changes, decline alerts and simulated arrival options. No consent means no notice. | E47, E48 |
| `/calendar/print` | Candidate | Preview the dated schedule with office contact and change warning. | E49 |
| `/results` | Candidate | Open result sources and separate review or safeguarding routes. Keep individual outcomes private. | E51, E52 |
| `/next` | Candidate | Plan a next step after results. Preserve earlier term details. | E53 |
| `/settings` | Family or Candidate | Set locale, contrast, type and assisted input. Confirm drafts before use. | E57, E60 |

These are design contracts only. Do not show unavailable features as working links. Preserve the full backlog in project documentation.
