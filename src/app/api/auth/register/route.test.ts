import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockCreateUser = vi.fn();

vi.mock("@/lib/user-service", () => ({
	createUserService: vi.fn(async () => ({
		createUser: mockCreateUser,
	})),
}));

import { POST } from "./route";

const validBody = {
	firstName: "Jane",
	lastName: "Smith",
	username: "jsmith",
	email: "jsmith@school.edu",
	password: "client-hashed-password",
};

function createRequest(body: unknown) {
	return new Request("http://localhost/api/auth/register", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

describe("Phase 3: POST /api/auth/register", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("returns 201 and user object on valid registration", async () => {
		mockCreateUser.mockResolvedValue({
			id: "user-1",
			firstName: "Jane",
			lastName: "Smith",
			username: "jsmith",
			email: "jsmith@school.edu",
		});

		const response = await POST(createRequest(validBody));
		const data = await response.json();

		expect(response.status).toBe(201);
		expect(data.success).toBe(true);
		expect(data.user).toMatchObject({
			id: "user-1",
			firstName: "Jane",
			lastName: "Smith",
			username: "jsmith",
			email: "jsmith@school.edu",
		});
	});

	it("returns 400 when required fields are missing", async () => {
		const response = await POST(
			createRequest({ firstName: "Jane", lastName: "Smith" }),
		);
		const data = await response.json();

		expect(response.status).toBe(400);
		expect(data.success).toBe(false);
		expect(data.error).toBeTruthy();
	});

	it("returns 400 when email format is invalid", async () => {
		const response = await POST(
			createRequest({ ...validBody, email: "not-an-email" }),
		);
		const data = await response.json();

		expect(response.status).toBe(400);
		expect(data.success).toBe(false);
		expect(data.error).toBeTruthy();
	});

	it("returns 409 when username or email already exists", async () => {
		mockCreateUser.mockRejectedValue(new Error("UNIQUE constraint failed"));

		const response = await POST(createRequest(validBody));
		const data = await response.json();

		expect(response.status).toBe(409);
		expect(data.success).toBe(false);
		expect(data.error).toBeTruthy();
	});

	it("returns 409 for D1-style unique constraint errors", async () => {
		mockCreateUser.mockRejectedValue({
			message:
				"UNIQUE constraint failed: users.email: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_UNIQUE)",
		});

		const response = await POST(createRequest(validBody));
		const data = await response.json();

		expect(response.status).toBe(409);
		expect(data.success).toBe(false);
		expect(data.error).toMatch(/already exists/i);
	});

	it("never returns password_hash in the response body", async () => {
		mockCreateUser.mockResolvedValue({
			id: "user-1",
			firstName: "Jane",
			lastName: "Smith",
			username: "jsmith",
			email: "jsmith@school.edu",
		});

		const response = await POST(createRequest(validBody));
		const text = await response.text();

		expect(text).not.toMatch(/password_hash/i);
		expect(text).not.toMatch(/passwordHash/i);
	});
});
