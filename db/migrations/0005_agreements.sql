-- Nirbhul: two people write down the same exam details without seeing each other's answers.
create table agreements (
  id uuid primary key,
  booking_id uuid not null references bookings(id) on delete cascade,
  paper_revision int not null,
  state text not null default 'answering' check (state in ('answering','confirming','review','done','ended')),
  round int not null default 1,
  open_fields text[] not null,
  expires_at timestamptz not null,
  opened_by uuid not null references profiles(id),
  opened_at timestamptz not null,
  ended_at timestamptz,
  end_reason text check (end_reason in ('changed','person','left','expired')),
  done_at timestamptz,
  check ((state = 'ended') = (ended_at is not null)),
  check (state <> 'done' or done_at is not null)
);
create unique index one_live_agreement on agreements(booking_id) where ended_at is null;

-- One full set of values per person and round.
create table agreement_answers (
  agreement_id uuid not null references agreements(id) on delete cascade,
  profile_id uuid not null references profiles(id),
  round int not null,
  answers jsonb not null,
  at timestamptz not null,
  primary key (agreement_id, profile_id, round)
);

-- One row per person, so pressing twice still counts once.
create table agreement_confirmations (
  agreement_id uuid not null references agreements(id) on delete cascade,
  profile_id uuid not null references profiles(id),
  at timestamptz not null,
  primary key (agreement_id, profile_id)
);
