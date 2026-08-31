import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const WRANGLER_PATH = join(ROOT, "wrangler.jsonc");
const MIGRATIONS_DIR = join(ROOT, "migrations");

describe("Phase 1: Database and Infrastructure", () => {
	it("wrangler.jsonc defines a D1 database binding named DB", () => {
		expect(existsSync(WRANGLER_PATH)).toBe(true);

		const wrangler = readFileSync(WRANGLER_PATH, "utf-8");
		expect(wrangler).toMatch(/d1_databases/);
		expect(wrangler).toMatch(/"binding"\s*:\s*"DB"/);
	});

	it("migrations directory contains a users table migration", () => {
		expect(existsSync(MIGRATIONS_DIR)).toBe(true);

		const migrationFiles = readdirSync(MIGRATIONS_DIR).filter((file) =>
			file.endsWith(".sql"),
		);
		expect(migrationFiles.length).toBeGreaterThan(0);

		const usersMigration = migrationFiles
			.map((file) => readFileSync(join(MIGRATIONS_DIR, file), "utf-8"))
			.find((sql) => /create table users/i.test(sql));

		expect(usersMigration).toBeDefined();
		expect(usersMigration).toMatch(/first_name/i);
		expect(usersMigration).toMatch(/last_name/i);
		expect(usersMigration).toMatch(/username/i);
		expect(usersMigration).toMatch(/email/i);
		expect(usersMigration).toMatch(/password_hash/i);
	});

	it("cloudflare-env.d.ts exposes a typed DB binding", () => {
		const envTypes = readFileSync(join(ROOT, "cloudflare-env.d.ts"), "utf-8");
		expect(envTypes).toMatch(/DB\s*:\s*D1Database/);
	});
});
