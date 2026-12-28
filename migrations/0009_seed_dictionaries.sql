-- 0009 · Reference dictionary seeds
-- GENERATED FILE - do not edit by hand.
-- Generator: scripts/generate-dictionary-seed.mjs (source: src/lib/seeds/*.json).
--
-- Idempotent: rows are matched by slug, so re-applying the migration refreshes
-- name/status/sort instead of duplicating. tr_companies and tr_skills are
-- deliberately absent - they accumulate from the app (CREATABLE_DICTIONARIES).

-- tr_grades (6 rows, from seeds/tr_grades.json)
insert into tr_grades (name, slug, status, sort) values
  ('Intern', 'intern', 'published', 1),
  ('Junior', 'junior', 'published', 2),
  ('Middle', 'middle', 'published', 3),
  ('Senior', 'senior', 'published', 4),
  ('Lead', 'lead', 'published', 5),
  ('Principal', 'principal', 'published', 6)
on conflict (slug) do update set
  name = excluded.name,
  status = excluded.status,
  sort = excluded.sort;

-- tr_roles (24 rows, from seeds/tr_roles.json)
insert into tr_roles (name, slug, status, sort) values
  ('Frontend', 'frontend', 'published', 1),
  ('Backend', 'backend', 'published', 2),
  ('Fullstack', 'fullstack', 'published', 3),
  ('Mobile', 'mobile', 'published', 4),
  ('DevOps', 'devops', 'published', 5),
  ('SRE', 'sre', 'published', 6),
  ('QA', 'qa', 'published', 7),
  ('Data Engineer', 'data-engineer', 'published', 8),
  ('Data Analyst', 'data-analyst', 'published', 9),
  ('ML Engineer', 'ml-engineer', 'published', 10),
  ('Business Analyst', 'business-analyst', 'published', 11),
  ('System Analyst', 'system-analyst', 'published', 12),
  ('Product Manager', 'product-manager', 'published', 13),
  ('Project Manager', 'project-manager', 'published', 14),
  ('Engineering Manager', 'engineering-manager', 'published', 15),
  ('Scrum Master', 'scrum-master', 'published', 16),
  ('Product Designer', 'product-designer', 'published', 17),
  ('UX/UI Designer', 'ux-ui-designer', 'published', 18),
  ('Solution Architect', 'solution-architect', 'published', 19),
  ('Security Engineer', 'security-engineer', 'published', 20),
  ('Embedded', 'embedded', 'published', 21),
  ('DBA', 'dba', 'published', 22),
  ('Technical Writer', 'technical-writer', 'published', 23),
  ('Support Engineer', 'support-engineer', 'published', 24)
on conflict (slug) do update set
  name = excluded.name,
  status = excluded.status,
  sort = excluded.sort;

-- tr_locations (2 rows, from seeds/tr_locations.json)
insert into tr_locations (name, slug, status, sort) values
  ('РФ', 'rf', 'published', 1),
  ('Глобал', 'global', 'published', 2)
on conflict (slug) do update set
  name = excluded.name,
  status = excluded.status,
  sort = excluded.sort;

-- tr_work_formats (3 rows, from seeds/tr_work_formats.json)
insert into tr_work_formats (name, slug, status, sort) values
  ('Удалённо', 'remote', 'published', 1),
  ('Гибрид', 'hybrid', 'published', 2),
  ('Офис', 'office', 'published', 3)
on conflict (slug) do update set
  name = excluded.name,
  status = excluded.status,
  sort = excluded.sort;
