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
		window.scrollTo = vi.fn();
		sessionStorage.setItem(
			"quizmaker:user",
			JSON.stringify({ id: "user-1" }),
		);
	});

	it("loads MCQ and PUTs on save", async () => {
		const user = userEvent.setup();
		const updatedMcq = {
			...sampleMcq,
			name: "Updated name",
			updatedAt: "2026-09-02T10:30:00.000Z",
		};
		vi.mocked(global.fetch)
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ success: true, mcq: sampleMcq }), {
					status: 200,
				}),
			)
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ success: true, mcq: updatedMcq }), {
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
			expect(screen.getByText(/saved successfully/i)).toBeInTheDocument();
		});
		expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
		expect(mockPush).not.toHaveBeenCalled();
	});

	it("shows error message and stays on edit page when save fails", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch)
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ success: true, mcq: sampleMcq }), {
					status: 200,
				}),
			)
			.mockResolvedValueOnce(
				new Response(
					JSON.stringify({ success: false, error: "Failed to update MCQ" }),
					{ status: 500 },
				),
			);

		render(<EditMcqPage />);

		expect(await screen.findByDisplayValue("Photosynthesis basics")).toBeInTheDocument();

		await user.click(screen.getByRole("button", { name: /save/i }));

		expect(await screen.findByText(/failed to update mcq/i)).toBeInTheDocument();
		expect(mockPush).not.toHaveBeenCalled();
	});

	it("shows back to list button at the top", async () => {
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(JSON.stringify({ success: true, mcq: sampleMcq }), {
				status: 200,
			}),
		);

		render(<EditMcqPage />);

		expect(await screen.findByDisplayValue("Photosynthesis basics")).toBeInTheDocument();
		const backLink = screen.getByRole("link", { name: /back to list/i });
		expect(backLink).toHaveAttribute("href", "/mcqs");
	});

	it("does not show id or timestamps on edit form", async () => {
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(JSON.stringify({ success: true, mcq: sampleMcq }), {
				status: 200,
			}),
		);

		render(<EditMcqPage />);

		expect(await screen.findByDisplayValue("Photosynthesis basics")).toBeInTheDocument();
		expect(screen.queryByText("mcq-1")).not.toBeInTheDocument();
		expect(screen.queryByText(/created at/i)).not.toBeInTheDocument();
		expect(screen.queryByText(/updated at/i)).not.toBeInTheDocument();
	});
});
