import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
	useParams: () => ({ id: "mcq-1" }),
}));

import PreviewMcqPage from "./page";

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

describe("Phase 4: MCQ preview page", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		global.fetch = vi.fn();
		sessionStorage.setItem(
			"quizmaker:user",
			JSON.stringify({ id: "user-1", firstName: "Jane", lastName: "Smith" }),
		);
	});

	it("submits attempt and shows correct/incorrect result", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch)
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ success: true, mcq: sampleMcq }), {
					status: 200,
				}),
			)
			.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						success: true,
						attempt: {
							id: "attempt-1",
							mcqId: "mcq-1",
							userId: "user-1",
							selectedChoiceId: "choice-2",
							isCorrect: true,
							createdAt: "2026-09-02T10:00:00.000Z",
						},
					}),
					{ status: 201 },
				),
			);

		render(<PreviewMcqPage />);

		expect(
			await screen.findByText("Which organelle carries out photosynthesis?"),
		).toBeInTheDocument();

		await user.click(screen.getByLabelText(/chloroplast/i));
		await user.click(screen.getByRole("button", { name: /submit answer/i }));

		await waitFor(() => {
			expect(global.fetch).toHaveBeenCalledWith(
				"/api/mcqs/attempt/mcq-1",
				expect.objectContaining({ method: "POST" }),
			);
			expect(screen.getByText(/correct/i)).toBeInTheDocument();
		});
	});
});
