-- Support around the family: helpers, corrections, private reports, plans and materials.

alter table profiles drop constraint profiles_role_check;
alter table profiles add constraint profiles_role_check
  check (role in ('family','staff','admin','worker','verifier','safety','candidate','scribe','officer','centre'));
-- A verifier with ties to a branch may not review it.
alter table profiles add column affiliated_branch_id uuid references branches(id);

alter table branches add column entrance text, add column route text, add column toilet text, add column access_checked_on date;

alter table service_checks add column reviewed_by uuid references profiles(id);
alter table service_checks add column note text not null default '';

-- A family lets one worker follow one case until a date, and can stop it.
create table assignments (
  id uuid primary key,
  case_id uuid not null references cases(id) on delete cascade,
  worker_id uuid not null references profiles(id),
  granted_at timestamptz not null,
  until_at timestamptz not null,
  ended_at timestamptz,
  check (until_at > granted_at)
);
create unique index one_worker_per_case on assignments(case_id) where ended_at is null;
create index assignments_worker on assignments(worker_id, until_at);

create table followups (
  id uuid primary key,
  case_id uuid not null references cases(id) on delete cascade,
  worker_id uuid not null references profiles(id),
  kind text not null check (kind in ('called','visited','explained','problem')),
  note text not null default '',
  at timestamptz not null
);
create index followups_case on followups(case_id, at);

create table corrections (
  id uuid primary key,
  service_id uuid not null references services(id),
  reporter_id uuid not null references profiles(id),
  field text not null check (field in ('fee','schedule','access','capacity','other')),
  detail text not null,
  state text not null default 'open' check (state in ('open','confirmed','rejected')),
  decided_by uuid references profiles(id),
  decided_at timestamptz,
  answer text not null default '',
  at timestamptz not null,
  check ((state = 'open') = (decided_at is null))
);
create index corrections_open on corrections(state, at);

create table incidents (
  id uuid primary key,
  reporter_id uuid not null references profiles(id),
  kind text not null check (kind in ('unsafe','pressure','privacy','discrimination','other')),
  detail text not null,
  urgent boolean not null default false,
  assigned_to uuid not null references profiles(id),
  state text not null default 'open' check (state in ('open','acting','resolved')),
  at timestamptz not null,
  updated_at timestamptz not null
);
create index incidents_assigned on incidents(assigned_to, state);

create table incident_actions (
  id uuid primary key,
  incident_id uuid not null references incidents(id) on delete cascade,
  actor_id uuid not null references profiles(id),
  note text not null,
  after_state text not null,
  at timestamptz not null
);

create table goals (
  id uuid primary key,
  family_id uuid not null references profiles(id),
  title text not null,
  kind text not null,
  case_id uuid references cases(id) on delete set null,
  at timestamptz not null
);
create index goals_family on goals(family_id, at);

create table goal_tasks (
  id uuid primary key,
  goal_id uuid not null references goals(id) on delete cascade,
  title text not null,
  owner text not null check (owner in ('family','institution','worker')),
  due_on date not null,
  done_at timestamptz
);

create table goal_costs (
  id uuid primary key,
  goal_id uuid not null references goals(id) on delete cascade,
  label text not null,
  kind text not null check (kind in ('cost','support')),
  amount_bdt int check (amount_bdt >= 0),
  period text not null check (period in ('month','once')),
  confirmed boolean not null default false,
  check (kind = 'cost' or amount_bdt is not null)
);

create table resources (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  format text not null check (format in ('easy','picture','braille','audio')),
  body text not null,
  source text not null,
  usage_rights text not null check (usage_rights in ('own','permitted','unclear')),
  reviewed_on date not null,
  expires_on date not null
);

-- Which version of the sample data this database holds.
create table demo_state (
  id boolean primary key default true check (id),
  version int not null
);

create table admin_log (
  id uuid primary key,
  actor_id uuid not null references profiles(id),
  action text not null,
  at timestamptz not null
);
