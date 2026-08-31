import { describe, expect, it } from "vitest";
import { isUniqueConstraintError } from "@/lib/auth-validation";

describe("isUniqueConstraintError", () => {
	it("detects standard Error messages", () => {
		expect(isUniqueConstraintError(new Error("UNIQUE constraint failed"))).toBe(
			true,
		);
		expect(
			isUniqueConstraintError(new Error("Username or email already exists")),
		).toBe(true);
	});

	it("detects D1-style error objects", () => {
		expect(
			isUniqueConstraintError({
				message:
					"UNIQUE constraint failed: users.email: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_UNIQUE)",
			}),
		).toBe(true);
	});
});
