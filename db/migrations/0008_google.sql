-- Google's own id for an account. The name and email are never stored.
alter table profiles add column google_sub text unique,
  add constraint google_family check (google_sub is null or role = 'family');
