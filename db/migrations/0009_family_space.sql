-- A family's own search defaults. Broad age range only. No name, contact, diagnosis or document.
create table family_prefs (
  profile_id uuid primary key references profiles(id) on delete cascade,
  age_band text not null check (age_band in ('0-5','6-10','11-14','15-17')),
  area text not null,
  needs text[] not null default '{}',
  goal text not null,
  budget_bdt integer check (budget_bdt >= 0),
  period text not null default 'month' check (period in ('month','once')),
  updated_at timestamptz not null
);

-- One row per family and service. Saving alone never asks for news.
create table saved_services (
  profile_id uuid not null references profiles(id) on delete cascade,
  service_id uuid not null references services(id) on delete cascade,
  alert boolean not null default false,
  saved_at timestamptz not null,
  primary key (profile_id, service_id)
);
create index saved_services_by_service on saved_services(service_id) where alert;

-- Counts how often a service went from closed or waiting to open, so one opening gives one message.
alter table services add column opening integer not null default 0;
create table service_alerts (
  profile_id uuid not null references profiles(id) on delete cascade,
  service_id uuid not null references services(id) on delete cascade,
  opening integer not null,
  primary key (profile_id, service_id, opening)
);
