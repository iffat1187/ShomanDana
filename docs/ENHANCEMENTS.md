# Six enhancements (H1 to H6)

Added on 31 December 2026 on top of the 90 planned features. They have their own IDs, so the counts in [FEATURES.md](FEATURES.md) do not change. All services, families and numbers are fictional.

| ID | What a person sees | Where | Status | Evidence |
| --- | --- | --- | --- | --- |
| H1 | When only the fee is in the way, the exact extra amount and a separate search for fee help. The school search comes back whole. | `/`, `/services/:id`, `/aid/:id` | working | `tests/upgrades.test.ts`, `e2e/upgrades.spec.ts` |
| H2 | "My support": what to do now, saved services, seat news, up to three matches and optional kept preferences | `/cases` | working | `tests/family.test.ts`, `e2e/upgrades.spec.ts` |
| H3 | Two or three services of one kind side by side, with unknown facts marked | `/compare` | working | `tests/upgrades.test.ts`, `e2e/upgrades.spec.ts` |
| H4 | Save a service, and separately ask to hear when a seat opens | `/`, `/services/:id`, `/compare`, `/cases` | working | `tests/family.test.ts`, `e2e/upgrades.spec.ts` |
| H5 | Speak a question, read and correct the text, then send it. Listen to the answer. | `/guide` | working with a stand-in for the browser's speech service. Not tried by hand with a real microphone. | `e2e/upgrades.spec.ts` |
| H6 | Area and service table of requests where a start is not confirmed | `/admin` | working | `tests/upgrades.test.ts`, `e2e/upgrades.spec.ts` |

## Rules that must stay true

- **H1.** `costGap` in `src/domain/match.ts` gives an amount only when the fee is the single obstacle and nothing is unknown. Looking for help never changes the school budget and never opens a blocked request. Fee help is a new case with new consent. The page address holds only the public service number.
- **H2.** Preferences belong to one account, need a tick and can be erased. Only an age range is kept, so a match always asks for the exact age. Answers typed in a search win over kept preferences.
- **H3.** Facts and suitability are read again on every visit. Nothing is called "best". A monthly and a one-time fee are not compared as numbers.
- **H4.** `withOpening` in `src/server/openings.ts` runs inside the change made by the branch or the verifier. Each opening has a number, and `service_alerts` allows one message per family, service and opening. Confirming the same open seat again sends nothing. No seat is held and no SMS or email is sent.
- **H5.** The microphone starts only after a notice and a second press. The browser may send speech to its maker's server. This app keeps no sound or transcript. Leaving the tab stops it.
- **H6.** `publishable` in `src/domain/gaps.ts` runs on the server before anything reaches the page. A group under five is dropped, and one more is held back if a subtraction from the totals would reveal it.
- `src/components/tab.tsx` empties the notes in the browser tab when someone signs out or changes account.

## Data

Migration `0009_family_space.sql` adds `family_prefs`, `saved_services`, `service_alerts` and `services.opening`. It changes no existing row. A database with sample version 6 receives only the new samples. The nightly reset clears saved services and preferences of the demo families, and keeps those of families who signed in with Google.

# Nearby scribes and institution map (N1, N2)

| ID | What a person sees | Where | Status | Evidence |
| --- | --- | --- | --- | --- |
| N1 | Scribes free on an exam date at every eligible school, nearest school first from a chosen centre, area or the device's position | `/scribes` | working with a stand-in for the device's position | `tests/nearby.test.ts`, `e2e/nearby.spec.ts` |
| N2 | Institutions as a list and a map, with filters, distance and each branch's programmes | `/institutions`, `/services/:id` | working with stand-in map pictures | the same files |

- **Privacy.** Only branches and exam centres have coordinates. A scribe is shown by code and school, never by place. The device's position is asked for only after a notice and a second press, stays in the page's memory, and is cleared on stop, on leaving or on sign-out. It is never sent, stored or drawn. Showing the map tells OpenStreetMap which area is viewed, so the map stays closed until the person opens it.
- **Matching.** Date, language and level decide first. Distance only orders schools within the same group, so a near school with nobody free never passes one that can help. A request goes to the scribe's own school, and the server refuses a scribe from another branch.
- **Distance** is a straight line, always marked as approximate. A branch without a published place stays in the list as "distance not known".
- **Map.** Leaflet with OpenStreetMap pictures and visible credit. Pins are made up, so no directions are offered for them. OpenStreetMap's public server has no uptime promise. A larger service would need its own provider.
- **Data.** Migration `0010_places.sql` adds places to `branches` and `centres` and changes no request or account. Sample version 8 fills them. `npm run db:nearby` adds four more made-up branches to a local database only and refuses when `DATABASE_URL` is set.
