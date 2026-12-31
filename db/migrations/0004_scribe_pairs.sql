-- Scribes with their own login, invitations per paper, office decisions and messages.

alter table scribes add column profile_id uuid unique references profiles(id);
alter table scribes add column skills text[] not null default '{}';
alter table scribes add column travel_minutes int not null default 60 check (travel_minutes between 0 and 600);
alter table scribes add column evidence_note text not null default '';
alter table scribes add column evidence_state text not null default 'missing' check (evidence_state in ('missing','waiting','verified','refused'));
alter table scribes add column evidence_until date;

-- Null means the authority has not published a rule on who may write.
alter table exams add column scribe_rule text;

-- The reason belongs to the scribe. No other query reads it.
create table scribe_blocks (
  id uuid primary key,
  scribe_id uuid not null references scribes(id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  reason text not null default '',
  check (start_at < end_at)
);

create table nominations (
  entry_id uuid primary key references entries(id) on delete cascade,
  primary_id uuid references scribes(id),
  standby_id uuid references scribes(id),
  office_help boolean not null default false,
  at timestamptz not null,
  check (primary_id is null or primary_id <> standby_id),
  check (office_help or primary_id is not null)
);

create table bookings (
  id uuid primary key,
  entry_paper_id uuid not null references entry_papers(id) on delete cascade,
  scribe_id uuid not null references scribes(id),
  role text not null check (role in ('primary','standby')),
  state text not null default 'invited' check (state in ('invited','accepted','approved','declined','refused','withdrawn','ended')),
  -- The version of the paper the scribe answered for, and the office approved.
  paper_revision int not null,
  scribe_note text not null default '',
  office_note text not null default '',
  rule text,
  invited_at timestamptz not null,
  answered_at timestamptz,
  decided_by uuid references profiles(id),
  decided_at timestamptz,
  handover_at timestamptz, scribe_yes_at timestamptz, candidate_yes_at timestamptz,
  version int not null default 1,
  check (state <> 'approved' or decided_by is not null)
);
create unique index one_booking_per_role on bookings(entry_paper_id, role) where state in ('invited','accepted','approved');
create unique index one_booking_per_scribe on bookings(entry_paper_id, scribe_id) where state in ('invited','accepted','approved');

create table booking_log (
  id bigint generated always as identity primary key,
  booking_id uuid not null references bookings(id) on delete cascade,
  event text not null,
  paper_revision int not null,
  note text not null default '',
  by_id uuid not null references profiles(id),
  at timestamptz not null
);

create table meetings (
  booking_id uuid primary key references bookings(id) on delete cascade,
  at timestamptz not null,
  place text not null,
  supervisor text not null,
  exercise text not null,
  done_at timestamptz
);

-- Private to the candidate and the office. Scribes are never shown this.
create table pairing_changes (
  id uuid primary key,
  booking_id uuid not null unique references bookings(id) on delete cascade,
  reason text not null,
  at timestamptz not null,
  handled_at timestamptz
);

-- A paper with nobody to write. It closes only when an approved scribe exists.
create table scribe_gaps (
  id uuid primary key default gen_random_uuid(),
  entry_paper_id uuid not null references entry_papers(id) on delete cascade,
  officer_id uuid not null references profiles(id),
  note text not null,
  next_update_at timestamptz not null,
  opened_at timestamptz not null,
  closed_at timestamptz
);
create unique index one_open_gap on scribe_gaps(entry_paper_id) where closed_at is null;

create table updates (
  id bigint generated always as identity primary key,
  profile_id uuid not null references profiles(id),
  body text not null,
  href text not null,
  at timestamptz not null,
  read_at timestamptz
);
create index updates_by_person on updates(profile_id, at desc);
