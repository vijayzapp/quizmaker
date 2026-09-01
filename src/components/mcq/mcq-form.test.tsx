import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { McqForm } from "./mcq-form";

const mockOnSubmit = vi.fn();
const mockOnCancel = vi.fn();

describe("Phase 4: McqForm", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders name, question text, and default two choice rows", () => {
		render(<McqForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

		expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/question text/i)).toBeInTheDocument();
		expect(screen.getAllByLabelText(/choice text/i)).toHaveLength(2);
	});

	it("allows adding up to six choices", async () => {
		const user = userEvent.setup();
		render(<McqForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

		const addButton = screen.getByRole("button", { name: /add choice/i });
		await user.click(addButton);
		await user.click(addButton);
		await user.click(addButton);
		await user.click(addButton);

		expect(screen.getAllByLabelText(/choice text/i)).toHaveLength(6);
		expect(addButton).toBeDisabled();
	});

	it("prevents removing below two choices", () => {
		render(<McqForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

		const removeButtons = screen.getAllByRole("button", { name: /remove choice/i });
		expect(removeButtons).toHaveLength(2);
		for (const button of removeButtons) {
			expect(button).toBeDisabled();
		}
	});

	it("calls onSubmit with form data when Save is clicked", async () => {
		const user = userEvent.setup();
		render(<McqForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

		await user.type(screen.getByLabelText(/name/i), "Photosynthesis");
		await user.type(
			screen.getByLabelText(/question text/i),
			"Which organelle carries out photosynthesis?",
		);

		const choiceInputs = screen.getAllByLabelText(/choice text/i);
		await user.type(choiceInputs[0], "Mitochondria");
		await user.type(choiceInputs[1], "Chloroplast");
		await user.click(screen.getByLabelText(/correct answer for choice 1/i));

		await user.click(screen.getByRole("button", { name: /save/i }));

		expect(mockOnSubmit).toHaveBeenCalledWith(
			expect.objectContaining({
				name: "Photosynthesis",
				questionText: "Which organelle carries out photosynthesis?",
				choices: expect.arrayContaining([
					expect.objectContaining({ choiceText: "Mitochondria", isCorrect: true }),
					expect.objectContaining({ choiceText: "Chloroplast", isCorrect: false }),
				]),
			}),
		);
	});

	it("navigates back on Cancel", async () => {
		const user = userEvent.setup();
		render(<McqForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

		await user.click(screen.getByRole("button", { name: /cancel/i }));

		expect(mockOnCancel).toHaveBeenCalled();
	});
});
