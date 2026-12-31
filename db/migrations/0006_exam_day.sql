-- The exam day and what follows: centre desk, help, arrival, results and next steps.
alter table profiles add column centre_code text;
alter table profiles add constraint centre_staff check ((role = 'centre') = (centre_code is not null));

alter table exams add column result_on date;
alter table exams add column recheck_until date;

-- What the office wrote to the centre. A later change makes the note out of date.
create table centre_notes (
  entry_paper_id uuid not null references entry_papers(id) on delete cascade,
  paper_revision int not null,
  content jsonb not null,
  sent_by uuid not null references profiles(id),
  sent_at timestamptz not null,
  seen_by uuid references profiles(id),
  seen_at timestamptz,
  primary key (entry_paper_id)
);

-- A null booking means the candidate. A mistaken entry is struck out, not erased.
create table checkins (
  id uuid primary key,
  entry_paper_id uuid not null references entry_papers(id) on delete cascade,
  booking_id uuid references bookings(id) on delete cascade,
  by_id uuid not null references profiles(id),
  at timestamptz not null,
  voided_at timestamptz,
  voided_by uuid references profiles(id)
);
create unique index one_candidate_checkin on checkins(entry_paper_id) where booking_id is null and voided_at is null;
create unique index one_scribe_checkin on checkins(booking_id) where booking_id is not null and voided_at is null;

create table help_cases (
  id uuid primary key,
  entry_id uuid not null references entries(id) on delete cascade,
  kind text not null check (kind in ('no_scribe','support','absent','route','missed','other')),
  note text not null default '',
  owner_id uuid not null references profiles(id),
  answer text not null default '',
  next_at timestamptz not null,
  times int not null default 1,
  opened_by uuid not null references profiles(id),
  at timestamptz not null,
  answered_at timestamptz,
  closed_at timestamptz
);
-- Asking again adds to the open case.
create unique index one_open_help on help_cases(entry_id, kind) where closed_at is null;

create table arrival_consents (
  candidate_id uuid primary key references profiles(id),
  recipient text not null check (recipient in ('guardian','teacher')),
  at timestamptz not null
);

-- Written by the candidate, read by the candidate.
create table results (
  entry_id uuid primary key references entries(id) on delete cascade,
  outcome text not null check (outcome in ('passed','again','waiting')),
  note text not null default '',
  at timestamptz not null
);

create table next_steps (
  id uuid primary key,
  candidate_id uuid not null references profiles(id),
  kind text not null check (kind in ('interview','subjects','admission','again','recheck')),
  title text not null,
  due_on date not null,
  at timestamptz not null,
  done_at timestamptz
);
