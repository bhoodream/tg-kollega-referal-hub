-- 0010 · Junction tables need a single-column primary key
-- A junction whose only key is the composite pair (parent, skill) is not
-- treated as a first-class table by every consumer of this schema: a
-- collection or table is registered only when it has a single-column primary
-- key. Writes can then appear to succeed while zero rows land in the
-- junction. Rebuild both junctions with a surrogate `id` primary key plus a
-- unique constraint on the pair. The pair stays unique; the application never
-- references the surrogate id.
--
-- The already-applied 0001–0009 files stay untouched (they live on existing
-- deployments). Rows recorded through the composite key are carried over,
-- canonical constraint/sequence names are restored after the swap, and the
-- 0008 reverse-lookup indexes are recreated (they dropped with the old table).
-- On a clean `docker compose up -d` the rebuilt tables are visible because
-- `migrate` completes before the rest of the stack starts; an existing stand
-- needs a restart of any process that caches table metadata after upgrading.

create table tr_profiles_tr_skills_new (
  id             integer generated always as identity primary key,
  tr_profiles_id integer not null references tr_profiles (id) on delete cascade,
  tr_skills_id   integer not null references tr_skills (id) on delete cascade,
  constraint tr_profiles_tr_skills_pair_key unique (tr_profiles_id, tr_skills_id)
);

insert into tr_profiles_tr_skills_new (tr_profiles_id, tr_skills_id)
  select tr_profiles_id, tr_skills_id
    from tr_profiles_tr_skills;

drop table tr_profiles_tr_skills;
alter table tr_profiles_tr_skills_new rename to tr_profiles_tr_skills;

alter table tr_profiles_tr_skills
  rename constraint tr_profiles_tr_skills_new_pkey to tr_profiles_tr_skills_pkey;
alter table tr_profiles_tr_skills
  rename constraint tr_profiles_tr_skills_new_tr_profiles_id_fkey
  to tr_profiles_tr_skills_tr_profiles_id_fkey;
alter table tr_profiles_tr_skills
  rename constraint tr_profiles_tr_skills_new_tr_skills_id_fkey
  to tr_profiles_tr_skills_tr_skills_id_fkey;
alter sequence tr_profiles_tr_skills_new_id_seq rename to tr_profiles_tr_skills_id_seq;

create index if not exists tr_profiles_tr_skills_skill on tr_profiles_tr_skills (tr_skills_id);

create table tr_opportunities_tr_skills_new (
  id                  integer generated always as identity primary key,
  tr_opportunities_id integer not null references tr_opportunities (id) on delete cascade,
  tr_skills_id        integer not null references tr_skills (id) on delete cascade,
  constraint tr_opportunities_tr_skills_pair_key unique (tr_opportunities_id, tr_skills_id)
);

insert into tr_opportunities_tr_skills_new (tr_opportunities_id, tr_skills_id)
  select tr_opportunities_id, tr_skills_id
    from tr_opportunities_tr_skills;

drop table tr_opportunities_tr_skills;
alter table tr_opportunities_tr_skills_new rename to tr_opportunities_tr_skills;

alter table tr_opportunities_tr_skills
  rename constraint tr_opportunities_tr_skills_new_pkey to tr_opportunities_tr_skills_pkey;
alter table tr_opportunities_tr_skills
  rename constraint tr_opportunities_tr_skills_new_tr_opportunities_id_fkey
  to tr_opportunities_tr_skills_tr_opportunities_id_fkey;
alter table tr_opportunities_tr_skills
  rename constraint tr_opportunities_tr_skills_new_tr_skills_id_fkey
  to tr_opportunities_tr_skills_tr_skills_id_fkey;
alter sequence tr_opportunities_tr_skills_new_id_seq rename to tr_opportunities_tr_skills_id_seq;

create index if not exists tr_opportunities_tr_skills_skill on tr_opportunities_tr_skills (tr_skills_id);
