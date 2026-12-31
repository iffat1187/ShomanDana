-- Core records: who may act, which services exist, and one family's request.

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('school','rehab','ngo')),
  identity_state text not null check (identity_state in ('pending','verified','suspended')),
  source_ref text not null,
  reviewed_on date not null,
  created_at timestamptz not null default now()
);

create table branches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  code text not null unique,
  label text not null,
  area text not null,
  contact_hint text not null,
  visit_note text not null default '',
  mandate_state text not null check (mandate_state in ('active','pending','suspended')),
  mandate_until date not null,
  created_at timestamptz not null default now(),
  unique (org_id, label)
);
create index branches_area on branches(area);

create table profiles (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  alias text not null,
  role text not null check (role in ('family','staff','admin')),
  branch_id uuid references branches(id),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((role = 'staff') = (branch_id is not null))
);

create table sessions (
  token_hash text primary key,
  profile_id uuid not null references profiles(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table services (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id),
  code text not null unique,
  kind text not null check (kind in ('education','therapy','reentry','materials','fee_help','scribe')),
  title text not null,
  summary text not null,
  min_age int not null check (min_age between 0 and 17),
  max_age int not null check (max_age between 0 and 17),
  supports text[] not null default '{}',
  missing text[] not null default '{}',
  languages text[] not null default '{}',
  schedule text not null,
  fee_bdt int check (fee_bdt >= 0),
  fee_period text not null check (fee_period in ('month','once')),
  capacity text not null check (capacity in ('open','waitlist','closed','unknown')),
  capacity_at timestamptz not null,
  public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (min_age <= max_age),
  check (not (supports && missing)),
  unique (id, branch_id)
);
create index services_kind on services(branch_id, kind);

create table service_checks (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references services(id),
  status text not null check (status in ('verified','pending','suspended')),
  evidence_ref text not null,
  scope text not null,
  checked_at timestamptz not null,
  valid_until date not null,
  created_at timestamptz not null default now()
);
create index service_checks_latest on service_checks(service_id, checked_at desc, id);

-- Scribes are shown by code only. They may be school students themselves.
create table scribes (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id),
  code text not null unique,
  level text not null check (level in ('5','6','7','8','9','10','hsc')),
  languages text[] not null,
  subjects text not null,
  area text not null,
  busy_on date[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table cases (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references profiles(id),
  kind text not null,
  age int not null check (age between 0 and 17),
  area text not null,
  needs text[] not null default '{}',
  budget_bdt int check (budget_bdt >= 0),
  period text not null check (period in ('month','once')),
  state text not null check (state in ('waiting','visit','needs_option','started')),
  exam_on date,
  writing_language text,
  student_level text check (student_level in ('6','7','8','9','ssc','hsc')),
  opened_at timestamptz not null,
  started_at timestamptz,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((state = 'started') = (started_at is not null)),
  check (case when kind = 'scribe'
    then exam_on is not null and writing_language is not null and student_level is not null
    else exam_on is null and writing_language is null and student_level is null end),
  unique (id, family_id)
);
create index cases_family on cases(family_id, opened_at desc);

create table consents (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null,
  service_id uuid not null,
  branch_id uuid not null,
  granted_by uuid not null,
  purpose text not null,
  field_keys text[] not null,
  granted_at timestamptz not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > granted_at),
  foreign key (case_id, granted_by) references cases(id, family_id) on delete cascade,
  foreign key (service_id, branch_id) references services(id, branch_id),
  unique (id, case_id, service_id, branch_id)
);

create table referrals (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null,
  service_id uuid not null,
  branch_id uuid not null,
  consent_id uuid not null unique,
  scribe_id uuid references scribes(id),
  exam_on date,
  status text not null check (status in ('sent','offered','declined','revoked','expired','received','unmet')),
  shared jsonb not null,
  sent_at timestamptz not null,
  due_at timestamptz not null,
  visit_at timestamptz,
  reason text check (reason in ('full','unsuitable','scribe_unavailable','other')),
  responded_by uuid references profiles(id),
  responded_at timestamptz,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'declined' or reason is not null),
  check (status not in ('offered','received','unmet') or visit_at is not null),
  check (scribe_id is null or exam_on is not null),
  foreign key (consent_id, case_id, service_id, branch_id)
    references consents(id, case_id, service_id, branch_id) on delete cascade,
  unique (id, case_id)
);
-- A case can wait on one institution at a time, and can succeed once.
create unique index one_active_referral on referrals(case_id) where status in ('sent','offered');
create unique index one_received_referral on referrals(case_id) where status = 'received';
-- One scribe cannot be promised to two students on the same day.
create unique index one_scribe_per_day on referrals(scribe_id, exam_on)
  where scribe_id is not null and status in ('sent','offered','received');
create index referrals_inbox on referrals(branch_id, status, due_at);

create table events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  referral_id uuid,
  actor_id uuid references profiles(id),
  action text not null,
  before_state text,
  after_state text not null,
  request_id uuid not null,
  input_digest text not null,
  at timestamptz not null,
  created_at timestamptz not null default now(),
  foreign key (referral_id, case_id) references referrals(id, case_id) on delete cascade
);
create unique index events_request on events(actor_id, request_id) where actor_id is not null;
create unique index events_system_request on events(request_id) where actor_id is null;
create index events_case on events(case_id, at);
