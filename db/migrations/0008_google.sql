-- A one-way code made from the Google account number. No name, email or photo is kept.
alter table profiles add column google_key text unique;
