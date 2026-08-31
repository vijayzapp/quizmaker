import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: mockPush }),
}));

vi.mock("@/lib/password-client", () => ({
	hashPasswordClient: vi.fn(async (password: string) => `hashed-${password}`),
}));

import LoginPage from "./page";

describe("Phase 4: Login page", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		global.fetch = vi.fn();
	});

	it("renders identifier and password fields", () => {
		render(<LoginPage />);

		expect(
			screen.getByLabelText(/username or email/i),
		).toBeInTheDocument();
		expect(screen.getByLabelText(/^password/i)).toBeInTheDocument();
	});

	it("hashes password client-side before POST on submit", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(
				JSON.stringify({
					success: true,
					user: {
						id: "1",
						firstName: "Jane",
						lastName: "Smith",
						username: "jsmith",
						email: "jsmith@school.edu",
					},
				}),
				{ status: 200 },
			),
		);

		render(<LoginPage />);

		await user.type(screen.getByLabelText(/username or email/i), "jsmith");
		await user.type(screen.getByLabelText(/^password/i), "Password123!");
		await user.click(screen.getByRole("button", { name: /log in/i }));

		await waitFor(() => {
			expect(global.fetch).toHaveBeenCalled();
		});

		const [, options] = vi.mocked(global.fetch).mock.calls[0];
		const body = JSON.parse(String(options?.body));
		expect(body.password).toBe("hashed-Password123!");
	});

	it("redirects to /mcqs on successful login", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(
				JSON.stringify({
					success: true,
					user: {
						id: "1",
						firstName: "Jane",
						lastName: "Smith",
						username: "jsmith",
						email: "jsmith@school.edu",
					},
				}),
				{ status: 200 },
			),
		);

		render(<LoginPage />);

		await user.type(screen.getByLabelText(/username or email/i), "jsmith");
		await user.type(screen.getByLabelText(/^password/i), "Password123!");
		await user.click(screen.getByRole("button", { name: /log in/i }));

		await waitFor(() => {
			expect(mockPush).toHaveBeenCalledWith("/mcqs");
		});
	});

	it("displays generic error for invalid credentials", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(
				JSON.stringify({
					success: false,
					error: "Invalid username or password",
				}),
				{ status: 401 },
			),
		);

		render(<LoginPage />);

		await user.type(screen.getByLabelText(/username or email/i), "jsmith");
		await user.type(screen.getByLabelText(/^password/i), "wrong");
		await user.click(screen.getByRole("button", { name: /log in/i }));

		expect(
			await screen.findByText(/invalid username or password/i),
		).toBeInTheDocument();
	});
});
