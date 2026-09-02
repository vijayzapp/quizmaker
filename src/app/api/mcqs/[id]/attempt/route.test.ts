import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockRecordAttempt = vi.fn();

vi.mock("@/lib/mcq-service", () => ({
	createMcqService: vi.fn(async () => ({
		recordAttempt: mockRecordAttempt,
	})),
}));

import { POST } from "@/app/api/mcqs/[id]/attempt/route";

function createContext(id: string) {
	return { params: Promise.resolve({ id }) };
}

function createRequest(body: unknown) {
	return new Request("http://localhost/api/mcqs/mcq-1/attempt", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

describe("Phase 3: POST /api/mcqs/[id]/attempt", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("POST returns 201 with attempt including isCorrect", async () => {
		mockRecordAttempt.mockResolvedValue({
			id: "attempt-1",
			mcqId: "mcq-1",
			userId: "user-1",
			selectedChoiceId: "choice-2",
			isCorrect: true,
			createdAt: "2026-09-02T10:00:00.000Z",
		});

		const response = await POST(
			createRequest({ userId: "user-1", selectedChoiceId: "choice-2" }),
			createContext("mcq-1"),
		);
		const data = await response.json();

		expect(response.status).toBe(201);
		expect(data.success).toBe(true);
		expect(data.attempt.isCorrect).toBe(true);
	});

	it("POST returns 400 when choice does not belong to MCQ", async () => {
		mockRecordAttempt.mockRejectedValue(
			new Error("Selected choice does not belong to this MCQ"),
		);

		const response = await POST(
			createRequest({ userId: "user-1", selectedChoiceId: "bad-choice" }),
			createContext("mcq-1"),
		);
		const data = await response.json();

		expect(response.status).toBe(400);
		expect(data.success).toBe(false);
	});

	it("POST returns 404 when MCQ not found", async () => {
		mockRecordAttempt.mockRejectedValue(new Error("MCQ not found"));

		const response = await POST(
			createRequest({ userId: "user-1", selectedChoiceId: "choice-1" }),
			createContext("missing"),
		);
		const data = await response.json();

		expect(response.status).toBe(404);
		expect(data.success).toBe(false);
	});
});
