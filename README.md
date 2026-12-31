# Shoman Dana (সমান ডানা)

**প্রতি শিশুর শিক্ষা, সেবা ও সুযোগ এক ঠিকানায়।**

Shoman Dana ("equal wings") helps families of underserved children in Bangladesh find a suitable school, support service or exam scribe, send a request with their consent, and get another option if the first one is full. It keeps following the request until the family says the help has really started.

> **Live: [shomandana.vercel.app](https://shomandana.vercel.app)**. Demo logins are on [/docs](https://shomandana.vercel.app/docs). Of the 90 planned features, 87 work, 2 are labelled simulations and 1 is partly done. [FEATURES.md](docs/FEATURES.md) has the evidence for each.

SEU CS Spark 2026, Domain B: [SDG 10, Reduced Inequalities](https://sdgs.un.org/goals/goal10), target 10.2.

| | |
| --- | --- |
| Live site | https://shomandana.vercel.app |
| Guide for judges | https://shomandana.vercel.app/docs |
| Version now running | https://shomandana.vercel.app/api/health |
| Team | Push&Pray |

**On this page:** [Problem](#the-problem) · [Innovation](#what-is-new-here) · [Impact](#intended-impact) · [How it works](#how-it-works) · [Features](#main-features) · [Demo logins](#demo-logins) · [Run it](#run-it-on-your-computer) · [Technology](#technology) · [Privacy](#privacy-and-safety) · [Tests](#tests) · [AI and libraries](#use-of-ai-and-third-party-work) · [Simulated parts](#what-is-simulated) · [Limits](#limits-and-next-steps)

## The problem

A list of schools does not tell a family what to do when a school says no.

[UNICEF Bangladesh mapped 211 facilities in 25 districts](https://www.unicef.org/bangladesh/en/reports/services-mapping-children-disabilities-bangladesh) that serve children with disabilities. Only one-third were fully functional, based on what the facilities reported about themselves.

So our main question is not how many schools are listed. It is whether the child who found one was able to start class.

Exams have the same gap. A student who cannot write unaided needs a scribe who is free that day, knows the language and is within the class limit. If the scribe turns out to be ineligible or cannot come, there may be no time to find another.

## Who it is for

- Children with disabilities and their families
- Street children and children who have dropped out of school
- Students who need a scribe to write their exam
- Families who need help with education costs
- Staff at schools and support centres who answer requests

## What is new here

Directories and scribe matching services already exist. What we add is everything that happens after the search.

| Usual experience | In Shoman Dana |
| --- | --- |
| A list ends at a phone number | The case continues after the search, until the family confirms that help started |
| After a "no", the family starts again | The next suitable option opens in the same case, and nothing is retyped |
| Information is shared once and spreads | Consent is given again for each institution. The first school cannot see where the family went next. |
| "Referred" is counted as success | Only the family can confirm that the service started |
| Staff see the whole file | Staff see an age range and the needs, not the child's name or the family's budget |
| A service that costs a little too much just disappears | The app shows the exact extra amount and offers a separate search for fee help |
| Two people agreeing is taken as correct | **Nirbhul** (নির্ভুল): candidate and scribe enter the exam details separately, and both are compared with the office notice. A mistake they share is still caught. |

Every match is made by written rules, so the app can say why an option fits or does not. No AI model decides anything about a child.

## Intended impact

The project addresses SDG target 10.2: the inclusion of all, whatever a person's age, disability or economic status. **It is a demo and has not been used by real families yet.** This is what it is designed to change:

| For | Intended change |
| --- | --- |
| Families | Fewer repeated explanations and fewer dead ends after a refusal |
| Children who are out of school | A social worker can search for a child who has no phone |
| Exam candidates | Scribe problems are found before exam day, with a standby ready |
| Schools and centres | Complete requests that fit the services they offer |
| Planners | A view of the areas and services where families asked but help is not confirmed |

**How we would measure it:** the share of requests where the family confirmed a start within 30 days, the number of cases that succeeded at a second institution, and the areas where a start is still missing. `/admin` already shows the 30-day share and the unconfirmed areas on the sample data. Counting second-institution successes separately would come with a pilot. Groups of fewer than five are hidden, so that no child can be recognised.

A real pilot could begin with a few approved institutions in one area, with a social worker supporting families who do not use a smartphone.

## How it works

1. **Search.** The family enters the kind of help, area, age, needs and budget. No diagnosis or child's name is asked for.
2. **Compare.** Each result shows its cost, whether it is taking requests, and why it does or does not fit.
3. **Consent.** Before sending, the family sees exactly what will and will not be shared, and with whom.
4. **Reply.** Staff at that branch offer a visit or explain why they cannot help.
5. **Next option.** If the answer is no, the family can choose another service in the same case and give new consent.
6. **Confirm.** Only the family can say that the service has started. An offered visit does not count as success.

**Example:** An eight-year-old who communicates with pictures needs a school within 500 taka a month. School A has no seats left. The parent agrees to send the same needs to School B, which offers a visit. The case is successful only when the parent confirms that class has started.

## Finding an exam scribe

A scribe (শ্রুতিলেখক) writes the exam for a student who cannot write it unaided.

1. The student enters the exam date, writing language and their class.
2. The app shows scribes who are free that day, know the language and are within the class limit. Anyone ruled out is shown with the reason.
3. With consent, the request goes to the school, which replies.
4. If that scribe cannot come, the app shows the next suitable one.

The class limits come from Bangladesh's 2025 scribe policy:

| Student | Highest class the scribe may be in |
| --- | --- |
| Class 6, 7, 8 or 9 | One class below the student |
| SSC | Class 8 |
| HSC | Class 10 |

A request sent here is not approval by the exam authority. The app says so clearly.

## Main features

| Area | What works in the demo |
| --- | --- |
| Finding help | Search without an account, reasons for each result, comparison, saved services, news when a seat opens, fee help |
| Requests | Consent, staff reply, second option, family confirmation, timeline |
| Family support | Plan with tasks and costs, social worker access that the family can stop, private safety reports |
| Scribes | Search by date, language and class limit, nearest school first, main and standby, invitations, handover |
| Exams | Notices, applications, supports, timetable, travel time and cost, Nirbhul check, exam-day centre desk, results and next steps |
| Real places | A map of 20 real schools and hospitals, each with its source |
| Access | Bangla first, large text, high contrast, keyboard use, light and dark, listening, spoken questions |

The [feature tracker](docs/FEATURES.md) lists 90 planned features: 87 work, 2 imitate outside work and 1 is partial. Six [later additions](docs/ENHANCEMENTS.md) and the maps are counted separately.

## Demo logins

All accounts are fictional and use the password `dana-demo-2026`. On `/login`, pressing a name fills it in.

| Role | Username | Try this |
| --- | --- | --- |
| Admin | `admin` | Results, service gaps, accounts, demo reset |
| Family | `family1`, `family2` | Search, send a request, choose the next option, confirm |
| Institution staff | `school-a`, `school-b`, `rehab-c`, `learning-d` | Reply to requests, change seats |
| Social worker | `worker` | Search for a child without a phone, follow a permitted case |
| Verifier | `verifier` | Renew evidence, decide on corrections |
| Safety officer | `safety1`, `safety2` | Private reports. Each officer sees only their own. |
| Exam candidate | `candidate1`, `candidate2`, `candidate3` | Application and timetable, Nirbhul check, exam day |
| Scribe | `scribe1`, `scribe2`, `scribe3` | Busy times, invitations, standby |
| Exam officer | `officer1`, `officer2` | Approve supports, correct a notice |
| Centre staff | `centre-n`, `centre-s` | Today's list and arrivals |

**Five-step test:** `family1` sends a request to School A. `school-a` says seats are full. `family1` picks School B with new consent. `school-b` offers a visit. `family1` confirms the start. The exact values to enter are on [/docs](https://shomandana.vercel.app/docs). The sample data goes back to the start every night.

## Run it on your computer

You need [Node.js 22 or newer](https://nodejs.org). There is no database to install and no `.env` file to fill in.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The sign-in page lists the sample accounts and fills in the shared demo password `dana-demo-2026`.

Google sign-in is optional. The button appears only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. `.env.example` lists the return addresses to register. It always opens a family account and stores a one-way code instead of a name, email or photo.

| Command | What it does |
| --- | --- |
| `npm test` | Rule, permission and database tests |
| `npm run build && npm run e2e` | The main journeys in a real browser. Run `npx playwright install chromium` once first. |
| `npm run lint` and `npm run typecheck` | Code checks |
| `npm run db:reset` | Puts the demo data back to the start. Stop the app first. |
| `npm run db:nearby` | Adds four more made-up branches to a local database, to try distances. |

Local data is kept in the `.data` folder. Set `DATABASE_URL` to use a PostgreSQL server instead.

## Technology

| Part | Choice |
| --- | --- |
| Web app and server | Next.js, TypeScript, Tailwind CSS |
| Live database | PostgreSQL on Neon |
| Local database | PGlite, so no database setup is needed |
| Hosting | Vercel |

Live site: https://shomandana.vercel.app. The video link will be added here when it is ready.

## Privacy and safety

- Search needs no name, phone number or diagnosis.
- The server checks the role, the owner and the branch on each request. Knowing a page address is not enough to open it.
- Consent names one institution, shows exactly what is shared and can be withdrawn.
- A device's position stays in the page's memory. It is never sent to our server or stored. Individual scribes are never shown on a map.
- Google sign-in keeps no name, email or photo.
- Therapy information helps people find a service. It is not a diagnosis or medical advice.

## Tests

On 31 December 2026, 126 rule, permission and database tests and 59 browser tests passed on the released version. They cover refused access as well as normal use, for example a family opening another family's case. The commands are under [Run it on your computer](#run-it-on-your-computer).

Browser tests use stand-ins for Google, the microphone, the device's position and map pictures. A screen reader user, a real microphone and Safari have not been tried yet.

## Use of AI and third-party work

**What the team did:** chose the problem and the people to help, wrote the product plan and the feature list, set the privacy and consent rules, decided the order of work, and reviewed and approved each release.

**What AI tools did:** OpenAI Codex helped organize the planning documents. Claude by Anthropic, working from the team's plan and instructions, wrote most of the application code and the automated tests, and helped with research and documentation. The app itself sends no data to an AI model.

| Used for | What |
| --- | --- |
| App | Next.js 16, React 19, TypeScript 6, Tailwind CSS 4, Leaflet 1.9, Lucide icons, server-only |
| 3D scenes | three.js (MIT) and people from Microsoft Rocketbox (MIT) |
| Building pictures | Made for this project in Blender. Skies from Poly Haven (CC0). Brick, wood and grass pictures from the three.js samples. Trees from Babylon.js (CC BY 4.0). |
| Database | PostgreSQL, node-postgres, PGlite for local use |
| Fonts | Baloo Da 2, Hind Siliguri (OFL), installed through Fontsource |
| Tests and tools | Vitest, Playwright, ESLint, tsx |
| Outside services | Vercel hosting, Neon database, Google sign-in (optional), OpenStreetMap map pictures, the browser's own speech service |
| Outside information | Scribe class limits from Schedule 1 of the 2025 scribe policy of Bangladesh. The 20 real places on `/map` use positions from Mapcarta (OpenStreetMap data) and the DGHS facility registry. Each place links to its sources. |

## What is simulated

Apart from the `/map` page, all institutions, services, prices, scribes and people in the demo are **fictional**. Every page says so. `/map` lists 20 real institutions from public sources. They are not partners, and no request can be sent to them. Requests are never sent to a real institution, and the demo must not be used to enter a real child's information.

| Part | In the demo |
| --- | --- |
| Institutions, prices, seats, scribes, exams, people | Made-up sample data, except the places on `/map` |
| Positions on `/institutions` | Made-up. Distances are straight-line estimates. |
| Requests, exam applications, approvals | Stay inside the demo. No school, board or office receives them. |
| Arrival notice to a guardian | A sample message in the app. No SMS or email is sent. |
| Verification of institutions | Uses sample documents |
| Questions on `/guide` | Answered by written rules, not an AI model |

## Limits and next steps

- Real use needs approved partner institutions, legal rules for a guardian's consent and a child-protection review.
- A scribe request here is not approval by an education board.
- The `/map` positions come from public sources and were not surveyed by us. Call before travelling.
- Next: a small pilot with real institutions, testing with disabled children, their families and screen reader users, and SMS for families without a smartphone.

## Pages

| Page | Purpose |
| --- | --- |
| `/` | Search and results |
| `/scribes` | Scribes free on an exam date, at every eligible school, nearest first |
| `/map` | 20 real schools and hospitals on a map of Bangladesh, with sources |
| `/institutions` | Institutions as a list and a map |
| `/services/:id` | Service details, source and date checked |
| `/login` | Demo accounts, and Google when it is set up |
| `/apply/:id` | Review and consent |
| `/cases`, `/cases/:id` | The family's own page: what to do now, requests, saved services, seat news and matches. Each request has its timeline, next option and outcome. |
| `/aid/:id` | A separate search for fee help when only the cost is in the way |
| `/compare` | Two or three services of one kind side by side |
| `/plan` | A family's goals, tasks, visit questions and total cost |
| `/report` | Private safety report from a family |
| `/inbox` | Requests sent to the staff member's own branch, and its seats |
| `/work` | Cases a family has let a worker follow, and search for a child without a phone |
| `/review` | Corrections and evidence for the verifier |
| `/safety` | Reports assigned to that safety officer |
| `/admin` | Totals, an area and service table of unconfirmed starts, accounts and demo reset |
| `/guide` | Questions answered from checked records by fixed rules, not AI. The question can be typed or spoken. |
| `/resources` | Easy-read, picture, braille and listening materials |
| `/settings` | Text size, contrast, colours and language |
| `/exams`, `/exams/[id]` | Exam notices, shortlist, superseded deadlines and an eligibility check |
| `/journey` | Travel time and cost between two exams, without an account |
| `/exam-home`, `/entries/[id]` | A candidate's next task, application, supports and centre access |
| `/calendar`, `/calendar/print` | Exam timetable, clashes, changed notices and a printed copy |
| `/entries/[id]/support` | Supports, choice of main and standby scribe, practice and a private request to change |
| `/scribe/invites`, `/scribe/calendar`, `/scribe/profile` | A scribe's invitations, duties, busy times and skills |
| `/agreements/:id`, `/agreements/:id/receipt` | Nirbhul: candidate and scribe answer separately, the office notice settles it, both confirm |
| `/office/review` | Exam office: applications, scribe matching, the next seven days, help requests, corrected notices and shortages |
| `/centre` | Centre desk: today's list with missing help first, identity-checked arrival, the office's written note |
| `/help`, `/updates` | One open case per problem with a named officer, and messages inside the app |
| `/results`, `/next` | A private self-written result, two separate review routes, next steps and earlier terms |
| `/docs` | Guide for judges, demo logins, tests and limits |

The site is in Bangla first and designed for phones, keyboards and screen readers. The drawings were made for this project in code.

## Documents

| Document | Use it for |
| --- | --- |
| [Enhancements](docs/ENHANCEMENTS.md) | Six later additions, H1 to H6, with rules and tests |
| [CLAUDE.md](CLAUDE.md) | Project instructions and the latest handoff |
| [Product requirements](docs/PRD.md) | Scope, journeys and all 90 features |
| [Implementation plan](docs/IMPLEMENTATION_PLAN.md) | Seven phases, with every feature placed in one |
| [Feature tracker](docs/FEATURES.md) | Priority, status and evidence for each feature |
| [Roles](docs/ROLES.md) | Who may see and do what |
| [Architecture](docs/ARCHITECTURE.md) | System boundaries and API contracts |
| [Database](docs/DATABASE.md) | Records, keys and constraints |
| [Algorithms](docs/ALGORITHMS.md) | Matching, second referral, agreement, travel and impact rules |
| [UI design](docs/UI_DESIGN.md) | Pages, layout and accessibility |
| [Demo data and tests](docs/DEMO_DATA.md) | Fictional scenario and checks T01 to T21 |
| [Submission notes](docs/SUBMISSION.md) | Form details, video outline, check results and going live |
| [Original Bangla plan](docs/ShishuSetu-Shoman-Dana-5h-Plan-BN.md) | The first full plan |
