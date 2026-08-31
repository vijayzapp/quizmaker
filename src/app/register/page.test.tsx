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

import RegisterPage from "./page";

describe("Phase 4: Register page", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		global.fetch = vi.fn();
	});

	it("renders all required registration fields", () => {
		render(<RegisterPage />);

		expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/last name/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/^username/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/^email/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/^password/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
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
				{ status: 201 },
			),
		);

		render(<RegisterPage />);

		await user.type(screen.getByLabelText(/first name/i), "Jane");
		await user.type(screen.getByLabelText(/last name/i), "Smith");
		await user.type(screen.getByLabelText(/^username/i), "jsmith");
		await user.type(screen.getByLabelText(/^email/i), "jsmith@school.edu");
		await user.type(screen.getByLabelText(/^password/i), "Password123!");
		await user.type(screen.getByLabelText(/confirm password/i), "Password123!");
		await user.click(screen.getByRole("button", { name: /register/i }));

		await waitFor(() => {
			expect(global.fetch).toHaveBeenCalled();
		});

		const [, options] = vi.mocked(global.fetch).mock.calls[0];
		const body = JSON.parse(String(options?.body));
		expect(body.password).toBe("hashed-Password123!");
	});

	it("redirects to /mcqs on successful registration", async () => {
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
				{ status: 201 },
			),
		);

		render(<RegisterPage />);

		await user.type(screen.getByLabelText(/first name/i), "Jane");
		await user.type(screen.getByLabelText(/last name/i), "Smith");
		await user.type(screen.getByLabelText(/^username/i), "jsmith");
		await user.type(screen.getByLabelText(/^email/i), "jsmith@school.edu");
		await user.type(screen.getByLabelText(/^password/i), "Password123!");
		await user.type(screen.getByLabelText(/confirm password/i), "Password123!");
		await user.click(screen.getByRole("button", { name: /register/i }));

		await waitFor(() => {
			expect(mockPush).toHaveBeenCalledWith("/mcqs");
		});
	});

	it("displays API validation errors inline", async () => {
		const user = userEvent.setup();
		vi.mocked(global.fetch).mockResolvedValue(
			new Response(
				JSON.stringify({ success: false, error: "Email is already registered" }),
				{ status: 409 },
			),
		);

		render(<RegisterPage />);

		await user.type(screen.getByLabelText(/first name/i), "Jane");
		await user.type(screen.getByLabelText(/last name/i), "Smith");
		await user.type(screen.getByLabelText(/^username/i), "jsmith");
		await user.type(screen.getByLabelText(/^email/i), "jsmith@school.edu");
		await user.type(screen.getByLabelText(/^password/i), "Password123!");
		await user.type(screen.getByLabelText(/confirm password/i), "Password123!");
		await user.click(screen.getByRole("button", { name: /register/i }));

		expect(
			await screen.findByText(/email is already registered/i),
		).toBeInTheDocument();
	});
});
