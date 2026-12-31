# Shoman Dana (সমান ডানা)

**প্রতি শিশুর শিক্ষা, সেবা ও সুযোগ এক ঠিকানায়।**

Shoman Dana ("equal wings") helps families of underserved children in Bangladesh find a suitable school, support service or exam scribe, send a request with their consent, and get another option if the first one is full. It keeps following the request until the family says the help has really started.

> **Status: in development.** The planning documents are complete and the app is being built. [FEATURES.md](docs/FEATURES.md) shows what works today, with evidence for each feature.

SEU CS Spark 2026, Domain B: [SDG 10, Reduced Inequalities](https://sdgs.un.org/goals/goal10), target 10.2.

## Documents

| Document | Use it for |
| --- | --- |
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
| [Original Bangla plan](docs/ShishuSetu-Shoman-Dana-5h-Plan-BN.md) | The first full plan |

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

## How it will work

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

The first version will not handle approval by the exam authority. The app will say so clearly.

## Planned first version

| Page | Purpose |
| --- | --- |
| `/` | Search and results |
| `/services/:id` | Service details, source and date checked |
| `/login` | Demo accounts |
| `/apply/:id` | Review and consent |
| `/cases` | The family's requests |
| `/cases/:id` | Timeline, next option and outcome |
| `/inbox` | Requests sent to the staff member's own branch |
| `/docs` | Guide for judges, demo logins, tests and limits |

There are three kinds of user:

- **Guest:** searches without an account.
- **Family:** sends requests, withdraws consent and confirms the outcome.
- **Institution staff:** see and answer only requests sent to their own branch.

The site will be in Bangla first and designed for phones, keyboards and screen readers.

## Demo data

All institutions, services, prices, scribes and people in the demo will be **fictional**. Every page will say so. Requests will never be sent to a real institution, and the demo must not be used to enter a real child's information.

## Planned technology

| Part | Choice |
| --- | --- |
| Web app and server | Next.js, TypeScript, Tailwind CSS |
| Live database | PostgreSQL on Neon |
| Local database | PGlite, so no database setup is needed |
| Hosting | Vercel |

Setup steps, test commands, demo logins, and the live site and video links will be added here as each part starts working.

## Build plan

- [ ] Foundation: database, demo data, login and first live version
- [ ] Search, results and service details
- [ ] Consent, requests and the staff inbox
- [ ] Next option, visits, withdrawal and family confirmation
- [ ] Scribe finding, return to school and education cost help
- [ ] Accessibility, automated tests and `/docs`

After the first version: social worker and verifier roles, verified real institutions, a full exam scribe approval process, and an AI guide.

## Use of AI

OpenAI Codex helped organize the planning documents. Claude, an AI assistant by Anthropic, helped with research, planning, this README and the application code. The first version of the app will not include AI features. We will list all AI help and libraries used here and in `/docs`.
