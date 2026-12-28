# tr_* schema as code

Migrations and reference seeds for the Telegram Referral Hub database.
The tables below **are** the schema, applied by `npm run db:migrate`. Directus no longer
owns it, but a stand that still runs Directus only registers collections with a
single-column primary key — see decision 9 below. The SQL files in this directory
are the source of truth for the field list; enumerations, lengths, ranges and
uniqueness rules are listed under Decisions taken here (especially decision 6).
They replace the Directus collections and the constraints that used to be applied by hand.

## Run

```bash
DATABASE_URL=postgres://user:pass@host:5432/tr_hub npm run db:migrate
DATABASE_URL=... npm run db:migrate:dry      # list pending files, change nothing
```

The runner (`scripts/db-migrate.mjs`) applies every `NNNN_*.sql` file in lexicographic
order, each inside its own transaction, and records it in `schema_migrations`
(version + sha256 checksum). Re-running is a no-op; a failed file rolls back whole.
A clean machine needs exactly one command to get the full schema and the dictionaries.

`pg` is a real dependency because the migration step runs as part of deployment.

## Reference seeds

`0009_seed_dictionaries.sql` is **generated** — do not edit it by hand:

```bash
npm run db:seed:generate   # regenerate from src/lib/seeds/*.json
npm run db:seed:check      # fail if the committed SQL is stale
```

The seed JSON files stay the editable source. The SQL is committed so that a fresh
database gets `tr_grades` (6), `tr_roles` (24), `tr_locations` (2) and
`tr_work_formats` (3) without the old "import JSON through Directed Content UI" step.
Seeds are idempotent (`on conflict (slug) do update`). `tr_companies` and `tr_skills`
are intentionally not seeded: they accumulate from the mini app
(`CREATABLE_DICTIONARIES`), and `scripts/seedDemoHubData.mjs` seeds its own demo rows.

## Files

| File | Contents |
|---|---|
| `0001_dictionaries.sql` | `tr_grades`, `tr_roles`, `tr_locations`, `tr_work_formats`, `tr_companies`, `tr_skills` + `tr_touch_date_updated()` trigger function |
| `0002_members_files.sql` | `tr_members`, `tr_files` (таблица файлов снимается в `0011`) |
| `0003_profiles.sql` | `tr_profiles`, junction `tr_profiles_tr_skills` |
| `0004_opportunities.sql` | `tr_opportunities`, junction `tr_opportunities_tr_skills` |
| `0005_referral_flow.sql` | `tr_referral_requests`, `tr_referral_feedback` |
| `0006_cv.sql` | `tr_cv_uploads`, `tr_cv_share_links` (снимаются в `0011`) |
| `0007_support_donations.sql` | `tr_support_donations` |
| `0008_indexes.sql` | secondary/composite indexes (quota, dedup, listings) |
| `0009_seed_dictionaries.sql` | generated reference seeds |
| `0010_junction_single_pk.sql` | rebuild `tr_profiles_tr_skills` / `tr_opportunities_tr_skills` with a surrogate `id` PK (issue #8: Directus ignores composite-PK collections), carrying over recorded rows |
| `0011_drop_cv_file_storage.sql` | drop `tr_cv_share_links`, `tr_cv_uploads`, `tr_files` and `tr_profiles.cv_file` (issues #13/#22; CV is an external `cv_url`) |

## Decisions taken here

1. **Table names keep the `tr_` prefix.** `src/lib/constants.ts` and every service
   already speak `tr_companies`, `tr_skills`, … Renaming buys nothing and would touch
   code this ticket does not own.
2. **Identity integer PK is kept, `public_id uuid` is kept next to it.** The integer
   `id` stays internal, `public_id` is what leaves the hub — the split the app already
   implements (`publicId.ts`, `relationId.ts`). Migrating `public_id` to be the primary
   key would force the whole data layer rewrite of the next ticket; it is not needed
   for the hub to work without Directus.
3. **`gen_random_uuid()` fills `public_id` in the database.** Directus generated it
   through `special: ["uuid"]` plus `withPublicIdOnCreate()` in the app. Both still
   work: an explicit value wins, otherwise Postgres generates one. This also makes
   `backfillPublicIds.ts` unnecessary for new rows.
4. **System timestamps stay in the database.** `date_created` / `date_updated` keep
   Directus's semantics thanks to the `tr_touch_date_updated()` trigger, so the app's
   `recordTimestamps.ts` keeps rendering "Обновлено …" without change.
5. **CV file storage is removed in `0011`.** Historical `0002`/`0006` still create
   `tr_files`, `tr_cv_uploads` and `tr_cv_share_links` so already-applied checksums
   stay valid; `0011` drops those tables and `tr_profiles.cv_file`. Profiles keep
   the external `cv_url`.
6. **All constraints are plain DDL.** Enumerations (`status`, `role`, `author_side`,
   `channel`, `currency`, `search_status`) are `text` + `check`, lengths are
   `varchar(n)`, ranges are `check` — that is exactly the list in
   `directus-constraints.md`, which was previously applied by hand through MCP. The
   unique index on `(request, author_side)` keeps the name Directus gave it,
   `tr_referral_feedback_request_side`.
7. **Dictionary `slug` is unique as well as `name`.** `name` is the Directus
   constraint; `slug` uniqueness is what makes the seed migration idempotent and gives
   the app a stable non-translatable key.
8. **Foreign keys use purpose-driven delete rules.** Ownership relations
   (opportunity → referrer, profile → member, request → opportunity) cascade; the
   `tr_files` reference sets to `null` on delete; dictionary references `restrict`, so
   a dictionary row in use cannot be deleted silently.
9. **Junction tables carry a surrogate single-column `id` PK (0010).** Directus
   registers a collection only when it has a single-column primary key; the composite
   `(parent, skill)` PK from 0003/0004 made it silently ignore the collections, so M2M
   skill writes vanished (issue #8). `0010` rebuilds both junctions with
   `id integer generated always as identity primary key` plus a unique pair constraint
   and carries the recorded rows over. Post-Directus (#13) the surrogate id is
   harmless: the pair stays unique and the app never references junction ids.

## Not in this migration set

Post-MVP tables that only exist in specs and never made it into the code:
`tr_settings`, `tr_cv_reviews`, `tr_hubs`. They are created when their feature lands.
