import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const MIGRATIONS_DIR = join(ROOT, "migrations");

describe("MCQ Phase 1: Database and Infrastructure", () => {
	it("migrations directory contains mcqs, mcq_choices, and mcq_attempts tables", () => {
		expect(existsSync(MIGRATIONS_DIR)).toBe(true);

		const migrationFiles = readdirSync(MIGRATIONS_DIR).filter((file) =>
			file.endsWith(".sql"),
		);
		expect(migrationFiles.length).toBeGreaterThanOrEqual(2);

		const mcqMigration = migrationFiles
			.map((file) => readFileSync(join(MIGRATIONS_DIR, file), "utf-8"))
			.find((sql) => /create table mcqs/i.test(sql));

		expect(mcqMigration).toBeDefined();
		expect(mcqMigration).toMatch(/question_text/i);
		expect(mcqMigration).toMatch(/create table mcq_choices/i);
		expect(mcqMigration).toMatch(/create table mcq_attempts/i);
		expect(mcqMigration).toMatch(/selected_choice_id/i);
		expect(mcqMigration).toMatch(/is_correct/i);
	});
});
