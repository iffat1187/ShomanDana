# Shoman Dana (সমান ডানা)

**প্রতি শিশুর শিক্ষা, সেবা ও সুযোগ এক ঠিকানায়।**

Shoman Dana ("equal wings") helps families of underserved children in Bangladesh find a suitable school, support service or exam scribe, send a request with their consent, and get another option if the first one is full. It keeps following the request until the family says the help has really started.

> **Live: [shomandana.vercel.app](https://shomandana.vercel.app)**. Demo logins are on [/docs](https://shomandana.vercel.app/docs). Of the 90 planned features, 87 work, 2 are labelled simulations and 1 is partly done. [FEATURES.md](docs/FEATURES.md) has the evidence for each.

SEU CS Spark 2026, Domain B: [SDG 10, Reduced Inequalities](https://sdgs.un.org/goals/goal10), target 10.2.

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

## The problem

A list of schools does not tell a family what to do when a school says no.

[UNICEF Bangladesh mapped 211 facilities in 25 districts](https://www.unicef.org/bangladesh/en/reports/services-mapping-children-disabilities-bangladesh) that serve children with disabilities. Only one-third were fully functional, based on what the facilities reported about themselves.

So our main question is not how many schools are listed. It is whether the child who found one was able to start class.

## Who it is for

- Children with disabilities and their families
- Street children and children who have dropped out of school
- Students who need a scribe to write their exam
- Families who need help with education costs
- Staff at schools and support centres who answer requests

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

## Demo data

Apart from the `/map` page, all institutions, services, prices, scribes and people in the demo are **fictional**. Every page says so. `/map` lists 20 real institutions from public sources. They are not partners, and no request can be sent to them. Requests are never sent to a real institution, and the demo must not be used to enter a real child's information.

## Technology

| Part | Choice |
| --- | --- |
| Web app and server | Next.js, TypeScript, Tailwind CSS |
| Live database | PostgreSQL on Neon |
| Local database | PGlite, so no database setup is needed |
| Hosting | Vercel |

Live site: https://shomandana.vercel.app. The video link will be added here when it is ready.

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

**Simulated:** apart from `/map`, all institutions, map positions, prices, seats, scribes, exams and people are made-up. Requests and approvals stay inside the demo. The arrival notice is a sample shown in the app, and no SMS or email is sent. The question page follows written rules and is not an AI model.
