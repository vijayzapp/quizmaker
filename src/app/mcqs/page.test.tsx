import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: mockPush }),
}));

import McqsPage from "./page";

const sampleMcqs = [
	{
		id: "mcq-1",
		name: "Photosynthesis basics",
		questionText: "Which organelle carries out photosynthesis?",
		createdAt: "2026-09-02T10:00:00.000Z",
		updatedAt: "2026-09-02T10:00:00.000Z",
	},
];

describe("Phase 4: MCQs list page", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		global.fetch = vi.fn();
		sessionStorage.clear();
		sessionStorage.setItem(
			"quizmaker:user",
			JSON.stringify({ id: "user-1", firstName: "Jane", lastName: "Smith" }),
		);
	});

	it("renders MCQ table with name and question text columns", async () => {
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(JSON.stringify({ success: true, mcqs: sampleMcqs }), {
				status: 200,
			}),
		);

		render(<McqsPage />);

		await waitFor(() => {
			expect(
				screen.getByRole("columnheader", { name: /name/i }),
			).toBeInTheDocument();
		});
		expect(
			screen.getByRole("columnheader", { name: /question text/i }),
		).toBeInTheDocument();
		expect(screen.getByText("Photosynthesis basics")).toBeInTheDocument();
	});

	it("navigates to /mcqs/new when Create is clicked", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(JSON.stringify({ success: true, mcqs: [] }), { status: 200 }),
		);

		render(<McqsPage />);

		await user.click(
			await screen.findByRole("button", { name: /create new question/i }),
		);

		expect(mockPush).toHaveBeenCalledWith("/mcqs/new");
	});

	it("shows Edit, Preview, Delete in row actions menu", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(JSON.stringify({ success: true, mcqs: sampleMcqs }), {
				status: 200,
			}),
		);

		render(<McqsPage />);

		await user.click(
			await screen.findByRole("button", {
				name: /actions for photosynthesis basics/i,
			}),
		);

		expect(screen.getByRole("menuitem", { name: /edit/i })).toBeInTheDocument();
		expect(screen.getByRole("menuitem", { name: /preview/i })).toBeInTheDocument();
		expect(screen.getByRole("menuitem", { name: /delete/i })).toBeInTheDocument();
	});

	it("retains logout button and user name display", async () => {
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(JSON.stringify({ success: true, mcqs: [] }), { status: 200 }),
		);

		render(<McqsPage />);

		expect(await screen.findByText(/jane smith/i)).toBeInTheDocument();
		expect(screen.getByRole("button", { name: /log out/i })).toBeInTheDocument();
	});
});
