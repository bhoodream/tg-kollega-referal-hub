// @vitest-environment node
// Integration test for migrations (issue #8): Directus ignores junction
// collections whose primary key is composite, so 0010 rebuilds
// tr_profiles_tr_skills / tr_opportunities_tr_skills with a surrogate
// single-column id plus a unique pair constraint — without touching the
// already-applied 0001–0009 files, and preserving the rows recorded before.
//
// Runs against a real Postgres pointed to by TEST_DATABASE_URL. The database
// is disposable: the test drops and recreates its `public` schema. CI provides
// a fresh service container; locally point it at a throwaway database, e.g.
//   docker run --rm -d --name kollega-pg -p 5439:5432 -e POSTGRES_DB=kollega_integ \
//     -e POSTGRES_USER=hub -e POSTGRES_PASSWORD=hub postgres:18-alpine
//   TEST_DATABASE_URL=postgres://hub:hub@localhost:5439/kollega_integ npm test
import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, readdir, symlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pg from "pg";

const execFileAsync = promisify(execFile);

const MIGRATION_UNDER_TEST = "0010_junction_single_pk.sql";
const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)(
  "migrations rebuild junction tables with a single-column pk",
  () => {
    let client: pg.Client;
    let tmpDir: string;
    let memberId: number;
    let companyId: number;
    let profileId: number;
    let opportunityId: number;
    let skillIds: number[];
    let seededProfilePairs: [number, number][];
    let seededOpportunityPairs: [number, number][];

    const runMigrator = async () => {
      const result = await execFileAsync(
        process.execPath,
        [path.join(tmpDir, "scripts", "db-migrate.mjs")],
        {
          env: { ...process.env, DATABASE_URL: databaseUrl! },
        },
      );
      expect(result.stderr).toBe("");
      return result.stdout;
    };

    const copyMigrationFiles = async (fileNames: string[]) => {
      const migrationsRoot = path.resolve(
        import.meta.dirname,
        "..",
        "..",
        "migrations",
      );
      for (const name of fileNames) {
        await cp(
          path.join(migrationsRoot, name),
          path.join(tmpDir, "migrations", name),
        );
      }
    };

    const primaryKeyColumns = async (table: string): Promise<string[]> => {
      const { rows } = await client.query(
        `select a.attname as column_name
         from pg_index i
         join pg_class c on c.oid = i.indrelid
         join pg_attribute a on a.attrelid = c.oid and a.attnum = any(i.indkey::int2[])
        where c.relname = $1 and i.indisprimary
        order by a.attnum`,
        [table],
      );
      return rows.map((row) => row.column_name);
    };

    const uniqueConstraintColumns = async (
      table: string,
    ): Promise<string[]> => {
      const { rows } = await client.query(
        `select a.attname as column_name
         from pg_constraint c
         join unnest(c.conkey) with ordinality as k(attnum, ord) on true
         join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
        where c.contype = 'u' and c.conrelid = $1::regclass
        order by k.ord`,
        [table],
      );
      return rows.map((row) => row.column_name);
    };

    beforeAll(async () => {
      client = new pg.Client({ connectionString: databaseUrl! });
      await client.connect();

      // Disposable database contract: everything in public goes away.
      await client.query("drop schema public cascade");
      await client.query("create schema public");

      tmpDir = await mkdtemp(path.join(os.tmpdir(), "kollega-migrate-"));
      await mkdir(path.join(tmpDir, "scripts"), { recursive: true });
      await mkdir(path.join(tmpDir, "migrations"), { recursive: true });
      await cp(
        path.resolve(
          import.meta.dirname,
          "..",
          "..",
          "scripts",
          "db-migrate.mjs",
        ),
        path.join(tmpDir, "scripts", "db-migrate.mjs"),
      );
      await cp(
        path.resolve(
          import.meta.dirname,
          "..",
          "..",
          "scripts",
          "resolveMigrateConnection.mjs",
        ),
        path.join(tmpDir, "scripts", "resolveMigrateConnection.mjs"),
      );
      // The copied runner resolves `pg` by walking up from its tmp location —
      // link the project's node_modules so the real script runs unmodified.
      await symlink(
        path.resolve(import.meta.dirname, "..", "..", "node_modules"),
        path.join(tmpDir, "node_modules"),
        "dir",
      );

      const allSqlFiles = (
        await readdir(
          path.resolve(import.meta.dirname, "..", "..", "migrations"),
        )
      )
        .filter((name) => name.endsWith(".sql"))
        .sort();
      await copyMigrationFiles(
        allSqlFiles.filter((name) => name < MIGRATION_UNDER_TEST),
      );
      const phaseA = await runMigrator();
      expect(phaseA).toContain("applied");

      // Fixtures recorded the old way — composite primary key, no surrogate id.
      companyId = (
        await client.query(
          `insert into tr_companies (name, slug) values ('Integ Co', 'integ-co') returning id`,
        )
      ).rows[0].id;
      skillIds = (
        await client.query(
          `insert into tr_skills (name, slug) values ('Integ Skill A', 'integ-skill-a'), ('Integ Skill B', 'integ-skill-b') returning id`,
        )
      ).rows
        .map((row: { id: number }) => row.id)
        .sort((a: number, b: number) => a - b);
      memberId = (
        await client.query(
          `insert into tr_members (telegram_id, display_name) values (910000001, 'Integ Candidate') returning id`,
        )
      ).rows[0].id;
      profileId = (
        await client.query(
          `insert into tr_profiles (member, headline, company) values ($1, 'Integ Backend', $2) returning id`,
          [memberId, companyId],
        )
      ).rows[0].id;
      opportunityId = (
        await client.query(
          `insert into tr_opportunities (referrer, company, title) values ($1, $2, 'Integ Role') returning id`,
          [memberId, companyId],
        )
      ).rows[0].id;

      seededProfilePairs = [
        [profileId, skillIds[0]],
        [profileId, skillIds[1]],
      ];
      seededOpportunityPairs = [[opportunityId, skillIds[1]]];
      for (const [profile, skill] of seededProfilePairs) {
        await client.query(
          `insert into tr_profiles_tr_skills (tr_profiles_id, tr_skills_id) values ($1, $2)`,
          [profile, skill],
        );
      }
      for (const [opportunity, skill] of seededOpportunityPairs) {
        await client.query(
          `insert into tr_opportunities_tr_skills (tr_opportunities_id, tr_skills_id) values ($1, $2)`,
          [opportunity, skill],
        );
      }
    });

    afterAll(async () => {
      await client?.end();
    });

    it("applies the rebuild on top of the recorded 0001–0009", async () => {
      const allSqlFiles = (
        await readdir(
          path.resolve(import.meta.dirname, "..", "..", "migrations"),
        )
      )
        .filter((name) => name.endsWith(".sql"))
        .sort();
      await copyMigrationFiles(
        allSqlFiles.filter((name) => name >= MIGRATION_UNDER_TEST),
      );

      const stdout = await runMigrator();

      expect(stdout).toContain(MIGRATION_UNDER_TEST);
      expect(stdout).toContain("0009_seed_dictionaries.sql  (already applied)");
      expect(stdout).toMatch(/2 applied, 9 skipped/);
    });

    it("gives both junction tables a single-column primary key", async () => {
      expect(await primaryKeyColumns("tr_profiles_tr_skills")).toEqual(["id"]);
      expect(await primaryKeyColumns("tr_opportunities_tr_skills")).toEqual([
        "id",
      ]);
    });

    it("keeps the unique pair constraint", async () => {
      expect(await uniqueConstraintColumns("tr_profiles_tr_skills")).toEqual([
        "tr_profiles_id",
        "tr_skills_id",
      ]);
      expect(
        await uniqueConstraintColumns("tr_opportunities_tr_skills"),
      ).toEqual(["tr_opportunities_id", "tr_skills_id"]);
    });

    it("restores the 0008 reverse-lookup indexes", async () => {
      for (const [table, index] of [
        ["tr_profiles_tr_skills", "tr_profiles_tr_skills_skill"],
        ["tr_opportunities_tr_skills", "tr_opportunities_tr_skills_skill"],
      ] as const) {
        const { rows } = await client.query(
          `select indexdef from pg_indexes where tablename = $1 and indexname = $2`,
          [table, index],
        );
        expect(rows, index).toHaveLength(1);
        expect(rows[0].indexdef, index).toContain("(tr_skills_id)");
      }
    });

    it("preserves the rows recorded before the rebuild", async () => {
      const readPairs = async (
        table: string,
        ownerColumn: string,
      ): Promise<[number, number][]> => {
        const { rows } = await client.query(
          `select ${ownerColumn}, tr_skills_id from ${table} order by id`,
        );
        return rows.map((row: Record<string, number>) => [
          row[ownerColumn],
          row.tr_skills_id,
        ]);
      };

      expect(
        await readPairs("tr_profiles_tr_skills", "tr_profiles_id"),
      ).toEqual(seededProfilePairs);
      expect(
        await readPairs("tr_opportunities_tr_skills", "tr_opportunities_id"),
      ).toEqual(seededOpportunityPairs);
    });

    it("assigns surrogate ids to rows inserted without one", async () => {
      const inserted = await client.query(
        `insert into tr_opportunities_tr_skills (tr_opportunities_id, tr_skills_id) values ($1, $2) returning id`,
        [opportunityId, skillIds[0]],
      );
      expect(Number.isInteger(inserted.rows[0].id)).toBe(true);
      expect(inserted.rows[0].id).toBeGreaterThan(0);
    });

    it("rejects a duplicate pair via the unique constraint", async () => {
      await expect(
        client.query(
          `insert into tr_profiles_tr_skills (tr_profiles_id, tr_skills_id) values ($1, $2)`,
          [profileId, skillIds[0]],
        ),
      ).rejects.toMatchObject({ code: "23505" });
    });

    it("cascades junction rows when a skill is deleted", async () => {
      // Both tables hold exactly one row for this skill at this point:
      // [profile, skillIds[0]] seeded, [opportunityId, skillIds[0]] from the
      // surrogate-id insert above. Assert the pre-delete counts so the
      // post-delete zeroes prove the cascade, not an empty fixture.
      for (const table of [
        "tr_profiles_tr_skills",
        "tr_opportunities_tr_skills",
      ]) {
        const before = await client.query(
          `select 1 from ${table} where tr_skills_id = $1`,
          [skillIds[0]],
        );
        expect(before.rows, table).toHaveLength(1);
      }

      await client.query(`delete from tr_skills where id = $1`, [skillIds[0]]);

      for (const table of [
        "tr_profiles_tr_skills",
        "tr_opportunities_tr_skills",
      ]) {
        const { rows } = await client.query(
          `select 1 from ${table} where tr_skills_id = $1`,
          [skillIds[0]],
        );
        expect(rows, table).toHaveLength(0);
      }
    });

    it("cascades junction rows when a profile is deleted", async () => {
      const before = await client.query(
        `select 1 from tr_profiles_tr_skills where tr_profiles_id = $1`,
        [profileId],
      );
      expect(before.rows).toHaveLength(1);

      await client.query(`delete from tr_profiles where id = $1`, [profileId]);

      const { rows } = await client.query(
        `select 1 from tr_profiles_tr_skills where tr_profiles_id = $1`,
        [profileId],
      );
      expect(rows).toHaveLength(0);
    });

    it("still cascades junction rows with their parent", async () => {
      const before = await client.query(
        `select 1 from tr_opportunities_tr_skills where tr_opportunities_id = $1`,
        [opportunityId],
      );
      expect(before.rows).toHaveLength(1);

      await client.query(`delete from tr_opportunities where id = $1`, [
        opportunityId,
      ]);
      const { rows } = await client.query(
        `select 1 from tr_opportunities_tr_skills where tr_opportunities_id = $1`,
        [opportunityId],
      );
      expect(rows).toHaveLength(0);
    });

    it("drops tr_files after 0011 (CV is an external url)", async () => {
      const { rows } = await client.query(
        `select table_name from information_schema.tables where table_schema = 'public' and table_name = 'tr_files'`,
      );
      expect(rows).toEqual([]);
    });
  },
);
