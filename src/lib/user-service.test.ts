import { describe, expect, it } from "vitest";
import { UserService } from "@/lib/user-service";
import { createMockD1 } from "@/test/helpers/mock-d1";

const baseInput = {
	firstName: "Jane",
	lastName: "Smith",
	username: "jsmith",
	email: "jsmith@school.edu",
	password: "client-hashed-password",
};

describe("Phase 2: UserService", () => {
	it("createUser persists a user and omits password_hash from the result", async () => {
		const service = new UserService(createMockD1());

		const user = await service.createUser(baseInput);

		expect(user.id).toBeTruthy();
		expect(user.firstName).toBe("Jane");
		expect(user.lastName).toBe("Smith");
		expect(user.username).toBe("jsmith");
		expect(user.email).toBe("jsmith@school.edu");
		expect(user).not.toHaveProperty("passwordHash");
		expect(user).not.toHaveProperty("password_hash");
	});

	it("createUser stores a hashed password rather than the client hash", async () => {
		const db = createMockD1();
		const service = new UserService(db);

		await service.createUser(baseInput);

		const stored = db.users[0];
		expect(stored.password_hash).toBeTruthy();
		expect(stored.password_hash).not.toBe(baseInput.password);
	});

	it("getUserById returns a user without password_hash", async () => {
		const service = new UserService(createMockD1());
		const created = await service.createUser(baseInput);

		const user = await service.getUserById(created.id);

		expect(user).not.toBeNull();
		expect(user?.id).toBe(created.id);
		expect(user).not.toHaveProperty("passwordHash");
		expect(user).not.toHaveProperty("password_hash");
	});

	it("getUserByIdentifier finds users by username or email", async () => {
		const service = new UserService(createMockD1());
		await service.createUser(baseInput);

		const byUsername = await service.getUserByIdentifier("jsmith");
		const byEmail = await service.getUserByIdentifier("jsmith@school.edu");

		expect(byUsername?.username).toBe("jsmith");
		expect(byEmail?.email).toBe("jsmith@school.edu");
	});

	it("updateUser updates profile fields and refreshes updated_at", async () => {
		const service = new UserService(createMockD1());
		const created = await service.createUser(baseInput);

		const updated = await service.updateUser(created.id, {
			firstName: "Janet",
			lastName: "Smith",
			username: "janet",
			email: "janet@school.edu",
		});

		expect(updated.firstName).toBe("Janet");
		expect(updated.username).toBe("janet");
		expect(updated.email).toBe("janet@school.edu");
		expect(new Date(updated.updatedAt).getTime()).toBeGreaterThanOrEqual(
			new Date(created.updatedAt).getTime(),
		);
	});

	it("deleteUser removes the user record", async () => {
		const service = new UserService(createMockD1());
		const created = await service.createUser(baseInput);

		await service.deleteUser(created.id);

		await expect(service.getUserById(created.id)).resolves.toBeNull();
	});

	it("verifyPassword returns true for valid credentials and false otherwise", async () => {
		const service = new UserService(createMockD1());
		await service.createUser(baseInput);

		const user = await service.getUserByIdentifier("jsmith");
		expect(user).not.toBeNull();

		await expect(
			service.verifyPassword(user!, baseInput.password),
		).resolves.toBe(true);
		await expect(
			service.verifyPassword(user!, "wrong-client-hash"),
		).resolves.toBe(false);
	});

	it("createUser rejects duplicate username or email", async () => {
		const service = new UserService(createMockD1());
		await service.createUser(baseInput);

		await expect(
			service.createUser({
				...baseInput,
				username: "other-user",
			}),
		).rejects.toThrow(/username|email|exists|unique/i);

		await expect(
			service.createUser({
				...baseInput,
				username: "another",
				email: "jsmith@school.edu",
			}),
		).rejects.toThrow(/username|email|exists|unique/i);
	});
});
