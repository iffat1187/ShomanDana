-- Exam notices, a candidate's own entries, timetable and journeys.

create table centres (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  area text not null,
  gate text, path text, toilet text, ramp text,
  checked_on date
);

create table exams (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  authority text not null,
  area text not null,
  officer_id uuid not null references profiles(id),
  -- Null means the notice does not say.
  min_age int, max_age int, level text, attendance int
);

-- Every published version stays, so an old deadline can be shown as replaced.
create table exam_notices (
  exam_id uuid not null references exams(id) on delete cascade,
  revision int not null,
  apply_by date not null,
  fee_bdt int check (fee_bdt >= 0),
  summary text not null,
  source text not null,
  published_at timestamptz not null,
  primary key (exam_id, revision)
);

create table papers (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references exams(id) on delete cascade,
  code text not null unique,
  subject text not null,
  revision int not null default 1
);

create table paper_versions (
  paper_id uuid not null references papers(id) on delete cascade,
  revision int not null,
  centre_id uuid not null references centres(id),
  room text not null,
  meeting_point text not null,
  report_at timestamptz not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  source text not null,
  published_at timestamptz not null,
  published_by uuid references profiles(id),
  primary key (paper_id, revision),
  check (report_at <= start_at and start_at < end_at)
);

create table entries (
  id uuid primary key,
  candidate_id uuid not null references profiles(id),
  exam_id uuid not null references exams(id) on delete cascade,
  state text not null default 'draft' check (state in ('draft','submitted','accepted','returned')),
  writing_language text not null default 'bn',
  question_format text not null default 'print' check (question_format in ('print','large','braille','read_aloud')),
  steps_done text[] not null default '{}',
  documents jsonb not null default '{}',
  fee_reported_at timestamptz,
  office_note text not null default '',
  version int not null default 1,
  at timestamptz not null,
  unique (candidate_id, exam_id)
);

-- The revision the candidate last looked at. A newer one is marked as changed.
create table entry_papers (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references entries(id) on delete cascade,
  paper_id uuid not null references papers(id) on delete cascade,
  seen_revision int not null,
  card_centre text, card_room text, card_report_at timestamptz,
  unique (entry_id, paper_id)
);

create table own_papers (
  id uuid primary key,
  candidate_id uuid not null references profiles(id),
  subject text not null,
  place text not null,
  report_at timestamptz not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  extra_minutes int not null default 0 check (extra_minutes between 0 and 240),
  check (report_at <= start_at and start_at < end_at)
);

create table adjustments (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references entries(id) on delete cascade,
  kind text not null check (kind in ('extra_time','ground_floor','written_instructions','computer','light','rest')),
  state text not null default 'asked' check (state in ('asked','approved','declined')),
  minutes int check (minutes between 1 and 240),
  answer text not null default '',
  decided_by uuid references profiles(id),
  decided_at timestamptz,
  unique (entry_id, kind),
  check ((state = 'asked') = (decided_at is null)),
  check ((kind = 'extra_time' and state = 'approved') = (minutes is not null))
);

create table exam_questions (
  id uuid primary key,
  exam_id uuid not null references exams(id) on delete cascade,
  candidate_id uuid not null references profiles(id),
  missing text[] not null,
  detail text not null,
  answer text,
  verdict text check (verdict in ('yes','no')),
  at timestamptz not null,
  answered_at timestamptz,
  check ((answer is null) = (verdict is null))
);
create unique index one_open_question on exam_questions(exam_id, candidate_id) where answer is null;

create table journeys (
  id uuid primary key,
  candidate_id uuid not null references profiles(id),
  from_key text not null,
  to_key text not null,
  label text not null,
  travel int not null check (travel between 0 and 1440),
  delay int not null check (delay between 0 and 1440),
  rest int not null check (rest between 0 and 1440),
  costs jsonb not null default '{}',
  funds_bdt int check (funds_bdt >= 0),
  chosen boolean not null default false,
  at timestamptz not null
);
create unique index one_chosen_journey on journeys(candidate_id, from_key, to_key) where chosen;

create table travel_options (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind text not null check (kind in ('lodging','transport')),
  name text not null,
  centre_id uuid not null references centres(id),
  detail text not null,
  cost_bdt int,
  reviewed_on date,
  valid_until date
);
