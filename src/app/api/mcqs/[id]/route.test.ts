import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetMcqById = vi.fn();
const mockUpdateMcq = vi.fn();
const mockDeleteMcq = vi.fn();

vi.mock("@/lib/mcq-service", () => ({
	createMcqService: vi.fn(async () => ({
		getMcqById: mockGetMcqById,
		updateMcq: mockUpdateMcq,
		deleteMcq: mockDeleteMcq,
	})),
}));

import { DELETE, GET, PUT } from "@/app/api/mcqs/[id]/route";

const sampleMcq = {
	id: "mcq-1",
	name: "Photosynthesis basics",
	questionText: "Which organelle carries out photosynthesis?",
	createdBy: "user-1",
	createdAt: "2026-09-02T10:00:00.000Z",
	updatedAt: "2026-09-02T10:00:00.000Z",
	choices: [
		{
			id: "choice-1",
			choiceText: "Mitochondria",
			isCorrect: false,
			sortOrder: 0,
		},
		{
			id: "choice-2",
			choiceText: "Chloroplast",
			isCorrect: true,
			sortOrder: 1,
		},
	],
};

const validBody = {
	name: "Updated name",
	questionText: "Updated question?",
	choices: [
		{ choiceText: "A", isCorrect: true },
		{ choiceText: "B", isCorrect: false },
	],
};

function createContext(id: string) {
	return { params: Promise.resolve({ id }) };
}

function createRequest(method: string, body?: unknown) {
	return new Request(`http://localhost/api/mcqs/mcq-1`, {
		method,
		headers: { "Content-Type": "application/json" },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
}

describe("Phase 3: /api/mcqs/[id]", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("GET returns 200 with mcq when found", async () => {
		mockGetMcqById.mockResolvedValue(sampleMcq);

		const response = await GET(createRequest("GET"), createContext("mcq-1"));
		const data = await response.json();

		expect(response.status).toBe(200);
		expect(data.success).toBe(true);
		expect(data.mcq.id).toBe("mcq-1");
		expect(data.mcq.choices).toHaveLength(2);
	});

	it("GET returns 404 when not found", async () => {
		mockGetMcqById.mockResolvedValue(null);

		const response = await GET(createRequest("GET"), createContext("missing"));
		const data = await response.json();

		expect(response.status).toBe(404);
		expect(data.success).toBe(false);
		expect(data.error).toMatch(/not found/i);
	});

	it("PUT returns 200 with updated mcq", async () => {
		mockUpdateMcq.mockResolvedValue({
			...sampleMcq,
			name: "Updated name",
			questionText: "Updated question?",
		});

		const response = await PUT(
			createRequest("PUT", validBody),
			createContext("mcq-1"),
		);
		const data = await response.json();

		expect(response.status).toBe(200);
		expect(data.success).toBe(true);
		expect(data.mcq.name).toBe("Updated name");
	});

	it("PUT returns 400 on validation failure", async () => {
		const response = await PUT(
			createRequest("PUT", { ...validBody, questionText: "" }),
			createContext("mcq-1"),
		);
		const data = await response.json();

		expect(response.status).toBe(400);
		expect(data.success).toBe(false);
		expect(mockUpdateMcq).not.toHaveBeenCalled();
	});

	it("DELETE returns 200 on success", async () => {
		mockDeleteMcq.mockResolvedValue(undefined);

		const response = await DELETE(
			createRequest("DELETE"),
			createContext("mcq-1"),
		);
		const data = await response.json();

		expect(response.status).toBe(200);
		expect(data.success).toBe(true);
	});

	it("DELETE returns 404 when not found", async () => {
		mockDeleteMcq.mockRejectedValue(new Error("MCQ not found"));

		const response = await DELETE(
			createRequest("DELETE"),
			createContext("missing"),
		);
		const data = await response.json();

		expect(response.status).toBe(404);
		expect(data.success).toBe(false);
	});
});
