import type { McqChoiceInput } from "@/lib/types/mcq";

const MIN_CHOICES = 2;
const MAX_CHOICES = 6;

export function isNonEmptyString(value: unknown): value is string {
	return typeof value === "string" && value.trim().length > 0;
}

export function validateMcqInput(
	name: unknown,
	questionText: unknown,
	choices: unknown,
): string | null {
	if (!isNonEmptyString(name)) {
		return "Name is required";
	}
	if (!isNonEmptyString(questionText)) {
		return "Question text is required";
	}
	if (!Array.isArray(choices)) {
		return "Choices are required";
	}
	if (choices.length < MIN_CHOICES || choices.length > MAX_CHOICES) {
		return `Each question must have between ${MIN_CHOICES} and ${MAX_CHOICES} choices`;
	}

	const normalizedChoices = choices as McqChoiceInput[];
	for (const choice of normalizedChoices) {
		if (!isNonEmptyString(choice?.choiceText)) {
			return "Each choice must have text";
		}
	}

	const correctCount = normalizedChoices.filter((choice) => choice.isCorrect).length;
	if (correctCount !== 1) {
		return "Exactly one choice must be marked as correct";
	}

	return null;
}

export function validateAttemptInput(
	userId: unknown,
	selectedChoiceId: unknown,
): string | null {
	if (!isNonEmptyString(userId)) {
		return "User ID is required";
	}
	if (!isNonEmptyString(selectedChoiceId)) {
		return "Selected choice is required";
	}
	return null;
}
