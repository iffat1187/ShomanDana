-- Public points for published places only. Children, families and scribes never get a location.
-- A missing point is allowed. Half a point or an impossible one is not.
alter table branches
  add column lat double precision,
  add column lng double precision,
  add column location_source text,
  add column location_demo boolean not null default true,
  add column location_public boolean not null default false,
  add column location_checked_on date,
  add constraint branches_point check ((lat is null) = (lng is null) and (lat is null or (lat between -90 and 90 and lng between -180 and 180))),
  add constraint branches_point_source check (not location_public or (lat is not null and location_source is not null and location_checked_on is not null));

alter table centres
  add column lat double precision,
  add column lng double precision,
  add column location_demo boolean not null default true,
  add constraint centres_point check ((lat is null) = (lng is null) and (lat is null or (lat between -90 and 90 and lng between -180 and 180)));
