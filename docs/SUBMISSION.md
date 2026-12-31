# Submission notes

Everything needed for the submission form and the video. Deadline: 31 December 2026, 6:00 PM Dhaka. No commit after that.

## For the form

| Field | Value |
| --- | --- |
| Domain and target | B, SDG 10 Reduced Inequalities, target 10.2 |
| Repository | https://github.com/iffat1187/ShomanDana |
| Commit | The full ID of the last commit on `main`. `/api/health` on the live site shows the version it runs. The two must match. |
| Live site | https://shomandana.vercel.app |
| Guide for judges | `/docs` on the live site |
| Demo logins | All listed on `/docs` and `/login`. One shared password: `dana-demo-2026` |
| Video | Not recorded yet |

**In one sentence:** Shoman Dana helps a family of an underserved child move from "no" to an actual start: find a school, therapy or exam scribe, share only what they agree to, get the next option after a refusal, and confirm that help really began.

**What is different:** a directory ends at a phone number. Here a refusal opens the next option in the same case, the first school cannot see where the family went next, and only the family can mark success. For exams, a mistake that candidate and scribe share is still caught, because both are compared with the office notice.

## Video, under 3 minutes

Use two browser windows, reset the demo from `/admin` first, and set text size to normal. Say at the start that all names are fictional.

| Time | Show | Say |
| --- | --- | --- |
| 0:00 | Home page | A list of schools does not tell a family what to do after a "no". |
| 0:15 | Search: school, age ৮, Savar, picture communication, ৫০০ taka | No name, phone or diagnosis is asked for. Each result says why it fits. |
| 0:35 | `family1` consents and sends to School A | The family sees exactly what is shared. |
| 0:50 | `school-a` declines: seats full | The school sees an age range, not a name or budget. |
| 1:05 | `family1` picks School B with new consent, `school-b` offers a visit | School A cannot see this. An offered visit is not success. |
| 1:25 | `family1` confirms the service started | Only now is it counted. |
| 1:35 | `candidate2`, then `scribe3`: both enter 2:00 PM | They agree with each other, and both are wrong. Only the time reopens. |
| 2:05 | `centre-n` | On exam day, the person whose help is missing comes first. |
| 2:20 | `/admin` service gaps | Shows where children are turned away, never a small group that could reveal one child. |
| 2:35 | `/docs` | What works, what is simulated, and what is only planned. |

## Checks

| Check | Command | Last result, 31 December 2026 |
| --- | --- | --- |
| Rules, permissions, database | `npm test` | 93 passed on PGlite and on PostgreSQL 16 |
| Real browser journeys | `npm run build && npm run e2e` | 31 passed on PGlite and on PostgreSQL 16 |
| Types, lint, production build | `npm run typecheck`, `npm run lint`, `npm run build` | Passed |
| Every reachable page for 11 roles and a guest, light on a computer and dark at 360px | axe-core 524 page views, run by hand | No broken link, console error, contrast failure or sideways scroll. Three small markup issues found and fixed. |

To run the tests on PostgreSQL, set `TEST_DATABASE_URL` to an **empty, disposable** database and use `npx vitest run --no-file-parallelism`. The tests erase it.

**Not checked:** a person using a screen reader, Safari, and real institutions, families or exam offices.

## Going live

Done on 31 December 2026 with the project owner's yes. A merge to `main` deploys again.

1. In Vercel, import the repository. The framework is found automatically.
2. Under Storage, create a Neon database in Singapore and connect it to the project for Production. This adds `DATABASE_URL`.
3. Add `CRON_SECRET` for Production: a long random value. Never put it in the repository or a chat.
4. Deploy `main`. The build creates the tables and adds the sample data.
5. Open `/api/health`, then follow the five steps on `/docs`.

**Google sign-in (optional).** The button stays hidden until both values below are set.

1. In Google Cloud, fill in the [Branding](https://console.cloud.google.com/auth/branding) page and set the [Audience](https://console.cloud.google.com/auth/audience) to External. Publish it, or only listed test users can enter.
2. On [Clients](https://console.cloud.google.com/auth/clients), create a client of type Web application with the redirect address `https://shomandana.vercel.app/api/auth/google/callback`.
3. In Vercel, add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Production, then deploy again.

The sample data returns to its starting state at 2 AM Dhaka every night. An admin can also reset it from `/admin`. If a new version has a problem, use Vercel's Instant Rollback to return to the previous one.
