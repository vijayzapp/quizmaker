import { describe, expect, it } from "vitest";
import { validateAttemptInput, validateMcqInput } from "@/lib/mcq-validation";

const validChoices = [
	{ choiceText: "Mitochondria", isCorrect: false },
	{ choiceText: "Chloroplast", isCorrect: true },
];

describe("Phase 2: MCQ validation", () => {
	it("rejects empty name or question text", () => {
		expect(validateMcqInput("", "Which organelle?", validChoices)).toMatch(
			/name/i,
		);
		expect(validateMcqInput("   ", "Which organelle?", validChoices)).toMatch(
			/name/i,
		);
		expect(validateMcqInput("Photosynthesis", "", validChoices)).toMatch(
			/question/i,
		);
		expect(validateMcqInput("Photosynthesis", "   ", validChoices)).toMatch(
			/question/i,
		);
	});

	it("rejects fewer than 2 or more than 6 choices", () => {
		expect(
			validateMcqInput("Photosynthesis", "Question?", [
				{ choiceText: "Only one", isCorrect: true },
			]),
		).toMatch(/between 2 and 6/i);

		expect(
			validateMcqInput("Photosynthesis", "Question?", [
				{ choiceText: "A", isCorrect: false },
				{ choiceText: "B", isCorrect: false },
				{ choiceText: "C", isCorrect: false },
				{ choiceText: "D", isCorrect: false },
				{ choiceText: "E", isCorrect: false },
				{ choiceText: "F", isCorrect: false },
				{ choiceText: "G", isCorrect: true },
			]),
		).toMatch(/between 2 and 6/i);
	});

	it("rejects when no choice or more than one choice is correct", () => {
		expect(
			validateMcqInput("Photosynthesis", "Question?", [
				{ choiceText: "A", isCorrect: false },
				{ choiceText: "B", isCorrect: false },
			]),
		).toMatch(/exactly one/i);

		expect(
			validateMcqInput("Photosynthesis", "Question?", [
				{ choiceText: "A", isCorrect: true },
				{ choiceText: "B", isCorrect: true },
			]),
		).toMatch(/exactly one/i);
	});

	it("accepts valid MCQ input", () => {
		expect(
			validateMcqInput("Photosynthesis", "Which organelle?", validChoices),
		).toBeNull();
	});

	it("rejects attempt input without userId or selectedChoiceId", () => {
		expect(validateAttemptInput("", "choice-1")).toMatch(/user/i);
		expect(validateAttemptInput("user-1", "")).toMatch(/choice/i);
	});

	it("accepts valid attempt input", () => {
		expect(validateAttemptInput("user-1", "choice-1")).toBeNull();
	});
});
