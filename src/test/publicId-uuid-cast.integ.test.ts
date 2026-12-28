// @vitest-environment node
// Regression for the 2026-12-26 prod incident (pass 004 follow-up): queries
// compared uuid `public_id` columns with `$1::text` — Postgres rejects
// `uuid = text` with 42883, so every public_id lookup 500ed on prod
// (resolveInternalId, getReferralRequestForMember). Unit tests mock `db`,
// so the SQL never ran against a real schema — this test does.
//
// Runs against a real Postgres pointed to by TEST_DATABASE_URL. The database
// is disposable: the test drops and recreates its `public` schema. CI provides
// a fresh service container; locally point it at a throwaway database, e.g.
//   docker run --rm -d --name kollega-pg -p 5439:5432 -e POSTGRES_DB=kollega_integ \
//     -e POSTGRES_USER=hub -e POSTGRES_PASSWORD=hub postgres:18-alpine
//   TEST_DATABASE_URL=postgres://hub:hub@localhost:5439/kollega_integ npm test
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pg from "pg";

const execFileAsync = promisify(execFile);

const databaseUrl = process.env.TEST_DATABASE_URL;
const repoRoot = path.resolve(import.meta.dirname, "..", "..");

describe.skipIf(!databaseUrl)(
  "public_id lookups run against a real schema",
  () => {
    let client: pg.Client;
    let dbPoolTouched = false;

    const seedReferralRequest = async () => {
      const referrer = await client.query(
        "insert into tr_members (telegram_id, display_name, role) values ($1, $2, 'referrer') returning id, public_id",
        [777001, "Integ Referrer"],
      );
      const candidate = await client.query(
        "insert into tr_members (telegram_id, display_name, role) values ($1, $2, 'candidate') returning id, public_id",
        [777002, "Integ Candidate"],
      );
      const company = await client.query(
        "insert into tr_companies (name) values ($1) returning id",
        ["Integ Co"],
      );
      const profile = await client.query(
        "insert into tr_profiles (member, headline) values ($1, $2) returning id",
        [candidate.rows[0].id, "Integ headline"],
      );
      const opportunity = await client.query(
        "insert into tr_opportunities (referrer, company, title, status) values ($1, $2, $3, 'published') returning id, public_id",
        [referrer.rows[0].id, company.rows[0].id, "Integ role"],
      );
      const request = await client.query(
        "insert into tr_referral_requests (opportunity, candidate, profile) values ($1, $2, $3) returning id, public_id",
        [opportunity.rows[0].id, candidate.rows[0].id, profile.rows[0].id],
      );
      return { candidate: candidate.rows[0], request: request.rows[0] };
    };

    const loadDbModule = async () => {
      process.env.DATABASE_URL = databaseUrl!;
      dbPoolTouched = true;
      return import("../lib/publicId");
    };

    beforeAll(async () => {
      client = new pg.Client({ connectionString: databaseUrl! });
      await client.connect();
      await client.query("drop schema if exists public cascade");
      await client.query("create schema public");
      const result = await execFileAsync(
        process.execPath,
        ["scripts/db-migrate.mjs"],
        {
          cwd: repoRoot,
          env: { ...process.env, DATABASE_URL: databaseUrl! },
        },
      );
      expect(result.stderr).toBe("");
    });

    afterAll(async () => {
      // Пул src/lib/db ленивый и без close живёт до процесса: его idle-
      // соединение ломает catalog-чанкинг drop→create schema в следующем
      // integ-файле (duplicate pg_namespace_nspname_index).
      if (dbPoolTouched) {
        const { getDbPool } = await import("../lib/db");
        await getDbPool().end();
      }
      await client.end();
    });

    it("resolveInternalId maps a member public_id to its internal id", async () => {
      const inserted = await client.query(
        "insert into tr_members (telegram_id, display_name) values ($1, $2) returning id, public_id",
        [777003, "Integ Member"],
      );
      const { resolveInternalId } = await loadDbModule();

      const id = await resolveInternalId(
        "tr_members",
        String(inserted.rows[0].public_id),
      );

      expect(id).toBe(String(inserted.rows[0].id));
    });

    it("getReferralRequestForMember finds a request by its public_id", async () => {
      const seeded = await seedReferralRequest();
      const { getReferralRequestForMember } = await import(
        "../lib/referralService"
      );
      const member = {
        id: seeded.candidate.id,
        public_id: seeded.candidate.public_id,
        telegram_id: 777002,
        telegram_username: null,
        display_name: "Integ Candidate",
        role: "candidate",
        role_changed_at: null,
        is_active: true,
        photo_url: null,
        date_created: new Date().toISOString(),
        date_updated: new Date().toISOString(),
      } as import("../lib/types").TrMember;

      const lookup = await getReferralRequestForMember(
        member,
        String(seeded.request.public_id),
      );

      expect(lookup).not.toBeNull();
      expect(lookup?.direction).toBe("outgoing");
      expect(String(lookup?.item.id)).toBe(String(seeded.request.id));
    });
  },
);
