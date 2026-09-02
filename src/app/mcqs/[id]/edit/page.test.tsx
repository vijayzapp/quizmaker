import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: mockPush }),
	useParams: () => ({ id: "mcq-1" }),
}));

import EditMcqPage from "./page";

const sampleMcq = {
	id: "mcq-1",
	name: "Photosynthesis basics",
	questionText: "Which organelle carries out photosynthesis?",
	createdBy: "user-1",
	createdAt: "2026-09-02T10:00:00.000Z",
	updatedAt: "2026-09-02T10:15:00.000Z",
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

describe("Phase 4: MCQ edit page", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		global.fetch = vi.fn();
	});

	it("loads MCQ and PUTs on save", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch)
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ success: true, mcq: sampleMcq }), {
					status: 200,
				}),
			)
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ success: true, mcq: sampleMcq }), {
					status: 200,
				}),
			);

		render(<EditMcqPage />);

		expect(await screen.findByDisplayValue("Photosynthesis basics")).toBeInTheDocument();

		await user.clear(screen.getByLabelText(/name/i));
		await user.type(screen.getByLabelText(/name/i), "Updated name");
		await user.click(screen.getByRole("button", { name: /save/i }));

		await waitFor(() => {
			expect(global.fetch).toHaveBeenCalledWith(
				"/api/mcqs/mcq-1",
				expect.objectContaining({ method: "PUT" }),
			);
		});
	});

	it("shows read-only id and timestamps", async () => {
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(JSON.stringify({ success: true, mcq: sampleMcq }), {
				status: 200,
			}),
		);

		render(<EditMcqPage />);

		expect(await screen.findByText("mcq-1")).toBeInTheDocument();
		expect(screen.getAllByText(/2026-09-02/i).length).toBeGreaterThan(0);
	});
});
