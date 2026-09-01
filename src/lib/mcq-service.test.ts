import { describe, expect, it } from "vitest";
import { McqService } from "@/lib/mcq-service";
import { createMockMcqD1 } from "@/test/helpers/mock-mcq-d1";

const baseInput = {
	name: "Photosynthesis basics",
	questionText: "Which organelle carries out photosynthesis?",
	createdBy: "user-1",
	choices: [
		{ choiceText: "Mitochondria", isCorrect: false },
		{ choiceText: "Chloroplast", isCorrect: true },
		{ choiceText: "Nucleus", isCorrect: false },
	],
};

describe("Phase 2: McqService", () => {
	it("createMcq persists MCQ and choices", async () => {
		const service = new McqService(createMockMcqD1());

		const mcq = await service.createMcq(baseInput);

		expect(mcq.id).toBeTruthy();
		expect(mcq.name).toBe("Photosynthesis basics");
		expect(mcq.questionText).toBe(
			"Which organelle carries out photosynthesis?",
		);
		expect(mcq.choices).toHaveLength(3);
		expect(mcq.choices.filter((choice) => choice.isCorrect)).toHaveLength(1);
	});

	it("listMcqs returns summaries without choices", async () => {
		const service = new McqService(createMockMcqD1());
		await service.createMcq(baseInput);

		const list = await service.listMcqs();

		expect(list).toHaveLength(1);
		expect(list[0]).toMatchObject({
			name: "Photosynthesis basics",
			questionText: "Which organelle carries out photosynthesis?",
		});
		expect(list[0]).not.toHaveProperty("choices");
	});

	it("getMcqById returns MCQ with ordered choices", async () => {
		const service = new McqService(createMockMcqD1());
		const created = await service.createMcq(baseInput);

		const mcq = await service.getMcqById(created.id);

		expect(mcq).not.toBeNull();
		expect(mcq?.choices).toHaveLength(3);
		expect(mcq?.choices[0].sortOrder).toBe(0);
		expect(mcq?.choices[1].sortOrder).toBe(1);
		expect(mcq?.choices[2].sortOrder).toBe(2);
	});

	it("updateMcq updates fields and replaces choices", async () => {
		const service = new McqService(createMockMcqD1());
		const created = await service.createMcq(baseInput);

		const updated = await service.updateMcq(created.id, {
			name: "Updated name",
			questionText: "Updated question?",
			choices: [
				{ choiceText: "New A", isCorrect: true },
				{ choiceText: "New B", isCorrect: false },
			],
		});

		expect(updated.name).toBe("Updated name");
		expect(updated.questionText).toBe("Updated question?");
		expect(updated.choices).toHaveLength(2);
		expect(updated.choices[0].choiceText).toBe("New A");
		expect(updated.choices[0].isCorrect).toBe(true);
	});

	it("updateMcq refreshes updated_at", async () => {
		const service = new McqService(createMockMcqD1());
		const created = await service.createMcq(baseInput);

		const updated = await service.updateMcq(created.id, {
			...baseInput,
			name: "Renamed",
		});

		expect(new Date(updated.updatedAt).getTime()).toBeGreaterThanOrEqual(
			new Date(created.updatedAt).getTime(),
		);
	});

	it("deleteMcq removes MCQ and related rows", async () => {
		const db = createMockMcqD1();
		const service = new McqService(db);
		const created = await service.createMcq(baseInput);

		await service.deleteMcq(created.id);

		await expect(service.getMcqById(created.id)).resolves.toBeNull();
		expect(db.choices).toHaveLength(0);
		expect(db.attempts).toHaveLength(0);
	});

	it("recordAttempt stores selection and is_correct true", async () => {
		const service = new McqService(createMockMcqD1());
		const created = await service.createMcq(baseInput);
		const correctChoice = created.choices.find((choice) => choice.isCorrect)!;

		const attempt = await service.recordAttempt(created.id, {
			userId: "user-1",
			selectedChoiceId: correctChoice.id,
		});

		expect(attempt.isCorrect).toBe(true);
		expect(attempt.selectedChoiceId).toBe(correctChoice.id);
		expect(attempt.userId).toBe("user-1");
	});

	it("recordAttempt stores is_correct false for wrong answer", async () => {
		const service = new McqService(createMockMcqD1());
		const created = await service.createMcq(baseInput);
		const wrongChoice = created.choices.find((choice) => !choice.isCorrect)!;

		const attempt = await service.recordAttempt(created.id, {
			userId: "user-1",
			selectedChoiceId: wrongChoice.id,
		});

		expect(attempt.isCorrect).toBe(false);
	});

	it("recordAttempt rejects choice not belonging to MCQ", async () => {
		const service = new McqService(createMockMcqD1());
		const created = await service.createMcq(baseInput);

		await expect(
			service.recordAttempt(created.id, {
				userId: "user-1",
				selectedChoiceId: "foreign-choice-id",
			}),
		).rejects.toThrow(/choice|belong|invalid/i);
	});
});
