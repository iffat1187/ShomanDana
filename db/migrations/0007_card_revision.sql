-- A saved card with no known revision stays visible but needs checking again.
alter table entry_papers add column card_revision int,
  add foreign key (paper_id, card_revision) references paper_versions(paper_id, revision);
