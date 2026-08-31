import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: mockPush }),
}));

import McqsPage from "./page";

describe("Phase 4: MCQs stub page", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		global.fetch = vi.fn();
		sessionStorage.clear();
	});

	it("renders MCQ stub heading and coming-soon message", () => {
		render(<McqsPage />);

		expect(
			screen.getByRole("heading", { name: /mcq test bank/i }),
		).toBeInTheDocument();
		expect(screen.getByText(/coming in the next sprint/i)).toBeInTheDocument();
	});

	it("displays logged-in user name when available", () => {
		sessionStorage.setItem(
			"quizmaker:user",
			JSON.stringify({ firstName: "Jane", lastName: "Smith" }),
		);

		render(<McqsPage />);

		expect(screen.getByText(/jane smith/i)).toBeInTheDocument();
	});

	it("calls logout endpoint and redirects to /login", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(JSON.stringify({ success: true }), { status: 200 }),
		);

		render(<McqsPage />);

		await user.click(screen.getByRole("button", { name: /log out/i }));

		await waitFor(() => {
			expect(global.fetch).toHaveBeenCalledWith(
				"/api/auth/logout",
				expect.objectContaining({ method: "POST" }),
			);
			expect(mockPush).toHaveBeenCalledWith("/login");
		});
	});
});
