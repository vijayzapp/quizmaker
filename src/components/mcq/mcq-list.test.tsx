import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { McqList } from "./mcq-list";
import type { McqSummary } from "@/lib/types/mcq";

const sampleMcqs: McqSummary[] = [
	{
		id: "mcq-1",
		name: "Photosynthesis basics",
		questionText: "Which organelle carries out photosynthesis?",
		createdAt: "2026-09-02T10:00:00.000Z",
		updatedAt: "2026-09-02T10:00:00.000Z",
	},
];

const mockOnEdit = vi.fn();
const mockOnPreview = vi.fn();
const mockOnDelete = vi.fn();

describe("Phase 4: McqList", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders table with name and question text columns", () => {
		render(
			<McqList
				mcqs={sampleMcqs}
				onEdit={mockOnEdit}
				onPreview={mockOnPreview}
				onDelete={mockOnDelete}
			/>,
		);

		expect(screen.getByRole("columnheader", { name: /name/i })).toBeInTheDocument();
		expect(
			screen.getByRole("columnheader", { name: /question text/i }),
		).toBeInTheDocument();
		expect(screen.getByText("Photosynthesis basics")).toBeInTheDocument();
		expect(
			screen.getByText("Which organelle carries out photosynthesis?"),
		).toBeInTheDocument();
	});

	it("shows Edit, Preview, Delete in row actions menu", async () => {
		const user = userEvent.setup();
		render(
			<McqList
				mcqs={sampleMcqs}
				onEdit={mockOnEdit}
				onPreview={mockOnPreview}
				onDelete={mockOnDelete}
			/>,
		);

		await user.click(screen.getByRole("button", { name: /actions for photosynthesis basics/i }));

		expect(screen.getByRole("menuitem", { name: /edit/i })).toBeInTheDocument();
		expect(screen.getByRole("menuitem", { name: /preview/i })).toBeInTheDocument();
		expect(screen.getByRole("menuitem", { name: /delete/i })).toBeInTheDocument();
	});

	it("calls onDelete after confirming delete dialog", async () => {
		const user = userEvent.setup();
		render(
			<McqList
				mcqs={sampleMcqs}
				onEdit={mockOnEdit}
				onPreview={mockOnPreview}
				onDelete={mockOnDelete}
			/>,
		);

		await user.click(screen.getByRole("button", { name: /actions for photosynthesis basics/i }));
		await user.click(screen.getByRole("menuitem", { name: /delete/i }));
		await user.click(screen.getByRole("button", { name: /^delete$/i }));

		await waitFor(() => {
			expect(mockOnDelete).toHaveBeenCalledWith("mcq-1");
		});
	});
});
