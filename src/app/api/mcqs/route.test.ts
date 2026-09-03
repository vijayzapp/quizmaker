import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockListMcqs = vi.fn();
const mockCreateMcq = vi.fn();

vi.mock("@/lib/mcq-service", () => ({
	createMcqService: vi.fn(async () => ({
		listMcqs: mockListMcqs,
		createMcq: mockCreateMcq,
	})),
}));

import { GET, POST } from "./route";

const validBody = {
	name: "Photosynthesis basics",
	questionText: "Which organelle carries out photosynthesis?",
	createdBy: "user-1",
	choices: [
		{ choiceText: "Mitochondria", isCorrect: false },
		{ choiceText: "Chloroplast", isCorrect: true },
	],
};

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

function createRequest(method: string, body?: unknown, userId?: string) {
	const url = new URL("http://localhost/api/mcqs");
	if (userId) {
		url.searchParams.set("userId", userId);
	}

	return new Request(url, {
		method,
		headers: { "Content-Type": "application/json" },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
}

describe("Phase 3: /api/mcqs", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("GET returns 200 with mcqs array", async () => {
		mockListMcqs.mockResolvedValue([
			{
				id: "mcq-1",
				name: "Photosynthesis basics",
				questionText: "Which organelle carries out photosynthesis?",
				createdAt: "2026-09-02T10:00:00.000Z",
				updatedAt: "2026-09-02T10:00:00.000Z",
			},
		]);

		const response = await GET(createRequest("GET", undefined, "user-1"));
		const data = await response.json();

		expect(response.status).toBe(200);
		expect(data.success).toBe(true);
		expect(data.mcqs).toHaveLength(1);
		expect(data.mcqs[0].name).toBe("Photosynthesis basics");
		expect(mockListMcqs).toHaveBeenCalledWith("user-1");
	});

	it("GET returns 400 when userId is missing", async () => {
		const response = await GET(createRequest("GET"));
		const data = await response.json();

		expect(response.status).toBe(400);
		expect(data.success).toBe(false);
		expect(mockListMcqs).not.toHaveBeenCalled();
	});

	it("POST returns 201 with created mcq on valid body", async () => {
		mockCreateMcq.mockResolvedValue(sampleMcq);

		const response = await POST(createRequest("POST", validBody));
		const data = await response.json();

		expect(response.status).toBe(201);
		expect(data.success).toBe(true);
		expect(data.mcq).toMatchObject({
			id: "mcq-1",
			name: "Photosynthesis basics",
		});
		expect(mockCreateMcq).toHaveBeenCalledWith(
			expect.objectContaining({
				name: "Photosynthesis basics",
				questionText: "Which organelle carries out photosynthesis?",
			}),
		);
	});

	it("POST returns 400 on validation failure", async () => {
		const response = await POST(
			createRequest("POST", { ...validBody, name: "" }),
		);
		const data = await response.json();

		expect(response.status).toBe(400);
		expect(data.success).toBe(false);
		expect(data.error).toBeTruthy();
		expect(mockCreateMcq).not.toHaveBeenCalled();
	});

	it("POST returns 400 when createdBy is missing", async () => {
		const response = await POST(
			createRequest("POST", {
				name: validBody.name,
				questionText: validBody.questionText,
				choices: validBody.choices,
			}),
		);
		const data = await response.json();

		expect(response.status).toBe(400);
		expect(data.success).toBe(false);
		expect(mockCreateMcq).not.toHaveBeenCalled();
	});
});
