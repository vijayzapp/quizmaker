import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: mockPush }),
}));

import NewMcqPage from "./page";

describe("Phase 4: MCQ create page", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		global.fetch = vi.fn();
		sessionStorage.setItem(
			"quizmaker:user",
			JSON.stringify({ id: "user-1" }),
		);
	});

	it("POSTs to /api/mcqs and redirects to /mcqs on success", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(
				JSON.stringify({
					success: true,
					mcq: { id: "mcq-1", name: "Photosynthesis" },
				}),
				{ status: 201 },
			),
		);

		render(<NewMcqPage />);

		await user.type(screen.getByLabelText(/name/i), "Photosynthesis");
		await user.type(
			screen.getByLabelText(/question text/i),
			"Which organelle carries out photosynthesis?",
		);

		const choiceInputs = screen.getAllByLabelText(/choice text/i);
		await user.type(choiceInputs[0], "Mitochondria");
		await user.type(choiceInputs[1], "Chloroplast");
		await user.click(screen.getByLabelText(/correct answer for choice 2/i));

		await user.click(screen.getByRole("button", { name: /save/i }));

		await waitFor(() => {
			expect(global.fetch).toHaveBeenCalledWith(
				"/api/mcqs",
				expect.objectContaining({ method: "POST" }),
			);
			expect(mockPush).toHaveBeenCalledWith("/mcqs");
		});
	});
});
