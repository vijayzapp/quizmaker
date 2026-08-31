import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";

describe("Phase 2: server password hashing", () => {
	it("hashPassword returns a non-empty encoded hash", async () => {
		const hash = await hashPassword("client-hashed-password");

		expect(hash).toBeTruthy();
		expect(hash).not.toBe("client-hashed-password");
	});

	it("verifyPassword returns true for a matching client-hashed password", async () => {
		const clientHash = "client-hashed-password";
		const storedHash = await hashPassword(clientHash);

		await expect(verifyPassword(storedHash, clientHash)).resolves.toBe(true);
	});

	it("verifyPassword returns false for a non-matching password", async () => {
		const storedHash = await hashPassword("correct-client-hash");

		await expect(verifyPassword(storedHash, "wrong-client-hash")).resolves.toBe(
			false,
		);
	});

	it("hashPassword produces different hashes for the same input across calls", async () => {
		const first = await hashPassword("same-input");
		const second = await hashPassword("same-input");

		expect(first).not.toBe(second);
	});
});
