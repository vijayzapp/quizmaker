import { describe, expect, it } from "vitest";
import { hashPasswordClient } from "@/lib/password-client";

describe("Phase 2: client password hashing", () => {
	it("hashPasswordClient returns a deterministic SHA-256 hex string", async () => {
		const first = await hashPasswordClient("MyPassword123!");
		const second = await hashPasswordClient("MyPassword123!");

		expect(first).toMatch(/^[a-f0-9]{64}$/i);
		expect(first).toBe(second);
	});

	it("hashPasswordClient returns different values for different passwords", async () => {
		const first = await hashPasswordClient("password-one");
		const second = await hashPasswordClient("password-two");

		expect(first).not.toBe(second);
	});
});
