import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetUserByIdentifier = vi.fn();
const mockVerifyPassword = vi.fn();

vi.mock("@/lib/user-service", () => ({
	createUserService: vi.fn(async () => ({
		getUserByIdentifier: mockGetUserByIdentifier,
		verifyPassword: mockVerifyPassword,
	})),
}));

import { POST } from "./route";

const authUser = {
	id: "user-1",
	firstName: "Jane",
	lastName: "Smith",
	username: "jsmith",
	email: "jsmith@school.edu",
	password_hash: "stored-hash",
};

function createRequest(body: unknown) {
	return new Request("http://localhost/api/auth/login", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

describe("Phase 3: POST /api/auth/login", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("returns 200 and user object for valid username login", async () => {
		mockGetUserByIdentifier.mockResolvedValue(authUser);
		mockVerifyPassword.mockResolvedValue(true);

		const response = await POST(
			createRequest({ identifier: "jsmith", password: "client-hashed-password" }),
		);
		const data = await response.json();

		expect(response.status).toBe(200);
		expect(data.success).toBe(true);
		expect(data.user).toMatchObject({
			id: "user-1",
			username: "jsmith",
			email: "jsmith@school.edu",
		});
	});

	it("returns 200 and user object for valid email login", async () => {
		mockGetUserByIdentifier.mockResolvedValue(authUser);
		mockVerifyPassword.mockResolvedValue(true);

		const response = await POST(
			createRequest({
				identifier: "jsmith@school.edu",
				password: "client-hashed-password",
			}),
		);
		const data = await response.json();

		expect(response.status).toBe(200);
		expect(data.success).toBe(true);
		expect(data.user.email).toBe("jsmith@school.edu");
	});

	it("returns 401 with generic error for wrong password", async () => {
		mockGetUserByIdentifier.mockResolvedValue(authUser);
		mockVerifyPassword.mockResolvedValue(false);

		const response = await POST(
			createRequest({ identifier: "jsmith", password: "wrong-hash" }),
		);
		const data = await response.json();

		expect(response.status).toBe(401);
		expect(data.success).toBe(false);
		expect(data.error).toMatch(/invalid username or password/i);
	});

	it("returns 401 with generic error for unknown identifier", async () => {
		mockGetUserByIdentifier.mockResolvedValue(null);

		const response = await POST(
			createRequest({ identifier: "nobody", password: "client-hashed-password" }),
		);
		const data = await response.json();

		expect(response.status).toBe(401);
		expect(data.success).toBe(false);
		expect(data.error).toMatch(/invalid username or password/i);
	});

	it("returns 400 when identifier or password is missing", async () => {
		const response = await POST(createRequest({ identifier: "jsmith" }));
		const data = await response.json();

		expect(response.status).toBe(400);
		expect(data.success).toBe(false);
		expect(data.error).toBeTruthy();
	});
});
