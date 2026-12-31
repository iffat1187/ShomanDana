# Implementation plan

[Requirements](PRD.md) · [Feature status](FEATURES.md) · [Tests](DEMO_DATA.md)

All 90 features have a place in one of six build phases. Phase 7 is release work. Times are for 31 December 2026, Asia/Dhaka.

## How each phase runs

1. Claude says which phase is starting.
2. The phase is built on its own branch (`phase-1`, `phase-2` and so on), with automated tests.
3. A pull request opens with a short list of what to try.
4. The project owner tests it locally and merges it.
5. The next phase starts.

| Phase | What works at the end | Features | Count | Ready for testing |
| --- | --- | --- | ---: | --- |
| 1. Family journey | Bangladeshi visual design, light and dark. Find a service or a scribe, give consent, get a reply, choose another provider, confirm that help started. | S01–S04, S06–S13, S16–S20, S22, S23, S26, S27, E56, E57, E59 | 24 | 12:20 PM |
| 2. Support around the family | Plan and total cost, visit preparation, corrections, resources and guide. Worker, Verifier, Safety and Admin dashboards. | S05, S14, S15, S21, S24, S25, S28–S30, E58 | 10 | 1:00 PM |
| 3. Exam planning | Exam notices, entries, checklist, timetable, clashes, travel time and cost, notice changes. | E01–E10, E33, E34, E41–E46, E49, E50 | 20 | 1:50 PM |
| 4. Scribes and approval | Nomination, invitations, availability, officer decision, withdrawal and standby. Scribe and Officer dashboards. | E11–E20, E36, E37, E39 | 13 | 2:30 PM |
| 5. Nirbhul | Two people enter exam details separately and compare them with the office record. | E21–E30 | 10 | 3:00 PM |
| 6. Exam day and after | Readiness, help, check-in, updates, results, next step, history. Centre dashboard. | E31, E32, E35, E38, E40, E47, E48, E51–E55, E60 | 13 | 3:40 PM |
| 7. Release | Full test run, Neon and Vercel, submission details, video. | No new features after 4 PM | | 4:00 to 5:00 PM |

## Checks for each phase

| Phase | Tests from DEMO_DATA.md |
| --- | --- |
| 1 | T01–T14, T21 |
| 2 | T15, T20 |
| 3 | T18 and timetable clashes |
| 4 | T16, T19 |
| 5 | T17 |
| 6 | Readiness, one open help case, verified check-in |
| 7 | Everything again, on a phone-sized screen, by keyboard, and on PostgreSQL |

## If time runs short

- Phase 1 comes first and is never cut. Scribe finding is part of it.
- Phases stay in order. Within a phase, the P2 rows in FEATURES.md go last.
- A feature that is not finished stays marked `planned` or `in progress` in FEATURES.md and gets no link in the app.
- New features stop at 4 PM. Development ends at 5 PM.

## What only the project owner does

- Test and merge each phase.
- Create the Neon database and connect Vercel, after the structure is ready.
- Approve going live.
- Record the video and submit before 6 PM.
