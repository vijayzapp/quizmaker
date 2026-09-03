import { getCloudflareContext } from "@opennextjs/cloudflare";
import type {
	CreateMcqInput,
	Mcq,
	McqAttempt,
	McqChoice,
	McqChoiceRow,
	McqRow,
	McqSummary,
	RecordAttemptInput,
	UpdateMcqInput,
} from "@/lib/types/mcq";

function toMcqChoice(row: McqChoiceRow): McqChoice {
	return {
		id: row.id,
		choiceText: row.choice_text,
		isCorrect: row.is_correct === 1,
		sortOrder: row.sort_order,
	};
}

function toMcqSummary(row: McqRow): McqSummary {
	return {
		id: row.id,
		name: row.name,
		questionText: row.question_text,
		createdAt: row.created_at,
		updatedAt: row.updated_at,
	};
}

function toMcq(row: McqRow, choiceRows: McqChoiceRow[]): Mcq {
	return {
		id: row.id,
		name: row.name,
		questionText: row.question_text,
		createdBy: row.created_by,
		createdAt: row.created_at,
		updatedAt: row.updated_at,
		choices: choiceRows.map(toMcqChoice),
	};
}

export class McqService {
	constructor(private readonly db: D1Database) {}

	async listMcqs(userId: string): Promise<McqSummary[]> {
		const result = await this.db
			.prepare(
				"SELECT * FROM mcqs WHERE created_by = ?1 ORDER BY updated_at DESC",
			)
			.bind(userId)
			.all<McqRow>();

		return result.results.map(toMcqSummary);
	}

	async getMcqById(id: string, userId?: string): Promise<Mcq | null> {
		const mcq = userId
			? await this.fetchMcqRowForUser(id, userId)
			: await this.fetchMcqRow(id);
		if (!mcq) {
			return null;
		}

		const choiceRows = await this.fetchChoiceRows(id);
		return toMcq(mcq, choiceRows);
	}

	async createMcq(input: CreateMcqInput): Promise<Mcq> {
		await this.db
			.prepare(
				`INSERT INTO mcqs (name, question_text, created_by)
         VALUES (?1, ?2, ?3)`,
			)
			.bind(input.name, input.questionText, input.createdBy ?? null)
			.run();

		const created = await this.fetchLatestMcqByName(input.name);
		if (!created) {
			throw new Error("Failed to create MCQ");
		}

		await this.insertChoices(created.id, input.choices);

		const mcq = await this.getMcqById(created.id);
		if (!mcq) {
			throw new Error("Failed to create MCQ");
		}

		return mcq;
	}

	async updateMcq(
		id: string,
		userId: string,
		input: UpdateMcqInput,
	): Promise<Mcq> {
		const existing = await this.fetchMcqRowForUser(id, userId);
		if (!existing) {
			throw new Error("MCQ not found");
		}

		await this.db
			.prepare(
				`UPDATE mcqs SET
          name = ?1,
          question_text = ?2,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = ?3`,
			)
			.bind(input.name, input.questionText, id)
			.run();

		// Attempts reference choice ids; remove them before replacing choices.
		await this.db
			.prepare("DELETE FROM mcq_attempts WHERE mcq_id = ?1")
			.bind(id)
			.run();

		await this.db
			.prepare("DELETE FROM mcq_choices WHERE mcq_id = ?1")
			.bind(id)
			.run();

		await this.insertChoices(id, input.choices);

		const updated = await this.getMcqById(id);
		if (!updated) {
			throw new Error("MCQ not found");
		}

		return updated;
	}

	async deleteMcq(id: string, userId: string): Promise<void> {
		const existing = await this.fetchMcqRowForUser(id, userId);
		if (!existing) {
			throw new Error("MCQ not found");
		}

		await this.db.prepare("DELETE FROM mcqs WHERE id = ?1").bind(id).run();
	}

	async recordAttempt(
		mcqId: string,
		input: RecordAttemptInput,
	): Promise<McqAttempt> {
		const mcq = await this.fetchMcqRowForUser(mcqId, input.userId);
		if (!mcq) {
			throw new Error("MCQ not found");
		}

		const choiceResult = await this.db
			.prepare("SELECT * FROM mcq_choices WHERE id = ?1")
			.bind(input.selectedChoiceId)
			.all<McqChoiceRow>();

		const choice = choiceResult.results[0];
		if (!choice || choice.mcq_id !== mcqId) {
			throw new Error("Selected choice does not belong to this MCQ");
		}

		const isCorrect = choice.is_correct === 1 ? 1 : 0;

		await this.db
			.prepare(
				`INSERT INTO mcq_attempts (mcq_id, user_id, selected_choice_id, is_correct)
         VALUES (?1, ?2, ?3, ?4)`,
			)
			.bind(mcqId, input.userId, input.selectedChoiceId, isCorrect)
			.run();

		const attempt = await this.fetchLatestAttempt(
			mcqId,
			input.userId,
			input.selectedChoiceId,
		);
		if (!attempt) {
			throw new Error("Failed to record attempt");
		}

		return {
			id: attempt.id,
			mcqId: attempt.mcq_id,
			userId: attempt.user_id,
			selectedChoiceId: attempt.selected_choice_id,
			isCorrect: attempt.is_correct === 1,
			createdAt: attempt.created_at,
		};
	}

	private async insertChoices(
		mcqId: string,
		choiceInputs: CreateMcqInput["choices"],
	): Promise<void> {
		for (const [index, choice] of choiceInputs.entries()) {
			await this.db
				.prepare(
					`INSERT INTO mcq_choices (mcq_id, choice_text, is_correct, sort_order)
           VALUES (?1, ?2, ?3, ?4)`,
				)
				.bind(
					mcqId,
					choice.choiceText,
					choice.isCorrect ? 1 : 0,
					index,
				)
				.run();
		}
	}

	private async fetchMcqRow(id: string): Promise<McqRow | null> {
		const result = await this.db
			.prepare("SELECT * FROM mcqs WHERE id = ?1")
			.bind(id)
			.all<McqRow>();

		return result.results[0] ?? null;
	}

	private async fetchMcqRowForUser(
		id: string,
		userId: string,
	): Promise<McqRow | null> {
		const result = await this.db
			.prepare("SELECT * FROM mcqs WHERE id = ?1 AND created_by = ?2")
			.bind(id, userId)
			.all<McqRow>();

		return result.results[0] ?? null;
	}

	private async fetchChoiceRows(mcqId: string): Promise<McqChoiceRow[]> {
		const result = await this.db
			.prepare(
				"SELECT * FROM mcq_choices WHERE mcq_id = ?1 ORDER BY sort_order ASC",
			)
			.bind(mcqId)
			.all<McqChoiceRow>();

		return result.results;
	}

	private async fetchLatestMcqByName(name: string): Promise<McqRow | null> {
		const result = await this.db
			.prepare("SELECT * FROM mcqs ORDER BY updated_at DESC")
			.all<McqRow>();

		return result.results.find((row) => row.name === name) ?? null;
	}

	private async fetchLatestAttempt(
		mcqId: string,
		userId: string,
		selectedChoiceId: string,
	) {
		const result = await this.db
			.prepare(
				`SELECT * FROM mcq_attempts
         WHERE mcq_id = ?1 AND user_id = ?2 AND selected_choice_id = ?3
         ORDER BY created_at DESC`,
			)
			.bind(mcqId, userId, selectedChoiceId)
			.all<{
				id: string;
				mcq_id: string;
				user_id: string;
				selected_choice_id: string;
				is_correct: number;
				created_at: string;
			}>();

		return result.results[0] ?? null;
	}
}

export async function createMcqService(): Promise<McqService> {
	const { env } = await getCloudflareContext();
	return new McqService(env.DB);
}
