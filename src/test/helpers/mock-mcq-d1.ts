import type {
	McqAttemptRow,
	McqChoiceRow,
	McqRow,
} from "@/lib/types/mcq";

function generateId(): string {
	return crypto.randomUUID().replace(/-/g, "");
}

export function createMockMcqD1() {
	const mcqs: McqRow[] = [];
	const choices: McqChoiceRow[] = [];
	const attempts: McqAttemptRow[] = [];

	const findMcqById = (id: string) => mcqs.find((mcq) => mcq.id === id);

	const findChoicesByMcqId = (mcqId: string) =>
		choices
			.filter((choice) => choice.mcq_id === mcqId)
			.sort((a, b) => a.sort_order - b.sort_order);

	function createStatement(normalizedSql: string, args: unknown[]) {
		return {
			async all<T>() {
				if (normalizedSql.includes("from mcqs where id")) {
					if (normalizedSql.includes("and created_by")) {
						const mcq = mcqs.find(
							(row) =>
								row.id === String(args[0]) &&
								row.created_by === String(args[1]),
						);
						return { results: mcq ? [mcq as T] : [] };
					}

					const mcq = findMcqById(String(args[0]));
					return { results: mcq ? [mcq as T] : [] };
				}

				if (
					normalizedSql.includes("from mcq_choices where mcq_id") &&
					normalizedSql.includes("order by sort_order")
				) {
					const rows = findChoicesByMcqId(String(args[0]));
					return { results: rows as T[] };
				}

				if (normalizedSql.includes("from mcq_choices where id")) {
					const choice = choices.find((row) => row.id === String(args[0]));
					return { results: choice ? [choice as T] : [] };
				}

				if (
					normalizedSql.includes("from mcqs") &&
					normalizedSql.includes("order by updated_at desc")
				) {
					let rows = [...mcqs];
					if (normalizedSql.includes("where created_by")) {
						rows = rows.filter(
							(row) => row.created_by === String(args[0]),
						);
					}

					rows.sort(
						(a, b) =>
							new Date(b.updated_at).getTime() -
							new Date(a.updated_at).getTime(),
					);
					return { results: rows as T[] };
				}

				if (normalizedSql.includes("from mcq_attempts")) {
					const mcqId = String(args[0]);
					const userId = String(args[1]);
					const selectedChoiceId = String(args[2]);
					const rows = attempts
						.filter(
							(attempt) =>
								attempt.mcq_id === mcqId &&
								attempt.user_id === userId &&
								attempt.selected_choice_id === selectedChoiceId,
						)
						.sort(
							(a, b) =>
								new Date(b.created_at).getTime() -
								new Date(a.created_at).getTime(),
						);
					return { results: rows as T[] };
				}

				return { results: [] as T[] };
			},
			async run() {
				if (normalizedSql.startsWith("insert into mcqs")) {
					const now = new Date().toISOString();
					const row: McqRow = {
						id: generateId(),
						name: String(args[0]),
						question_text: String(args[1]),
						created_by:
							args[2] === undefined || args[2] === null
								? null
								: String(args[2]),
						created_at: now,
						updated_at: now,
					};
					mcqs.push(row);
					return { success: true };
				}

				if (normalizedSql.startsWith("insert into mcq_choices")) {
					const now = new Date().toISOString();
					const row: McqChoiceRow = {
						id: generateId(),
						mcq_id: String(args[0]),
						choice_text: String(args[1]),
						is_correct: Number(args[2]),
						sort_order: Number(args[3]),
						created_at: now,
						updated_at: now,
					};
					choices.push(row);
					return { success: true };
				}

				if (normalizedSql.startsWith("insert into mcq_attempts")) {
					const now = new Date().toISOString();
					const row: McqAttemptRow = {
						id: generateId(),
						mcq_id: String(args[0]),
						user_id: String(args[1]),
						selected_choice_id: String(args[2]),
						is_correct: Number(args[3]),
						created_at: now,
					};
					attempts.push(row);
					return { success: true };
				}

				if (normalizedSql.startsWith("update mcqs set")) {
					const id = String(args.at(-1));
					const mcq = findMcqById(id);
					if (!mcq) {
						return { success: false };
					}

					mcq.name = String(args[0]);
					mcq.question_text = String(args[1]);
					mcq.updated_at = new Date().toISOString();
					return { success: true };
				}

				if (normalizedSql.startsWith("delete from mcq_attempts where mcq_id")) {
					const mcqId = String(args[0]);
					for (let index = attempts.length - 1; index >= 0; index -= 1) {
						if (attempts[index].mcq_id === mcqId) {
							attempts.splice(index, 1);
						}
					}
					return { success: true };
				}

				if (normalizedSql.startsWith("delete from mcq_choices where mcq_id")) {
					const mcqId = String(args[0]);
					for (let index = choices.length - 1; index >= 0; index -= 1) {
						if (choices[index].mcq_id === mcqId) {
							choices.splice(index, 1);
						}
					}
					return { success: true };
				}

				if (normalizedSql.startsWith("delete from mcqs where id")) {
					const id = String(args[0]);
					const mcqIndex = mcqs.findIndex((row) => row.id === id);
					if (mcqIndex < 0) {
						return { success: false };
					}

					mcqs.splice(mcqIndex, 1);
					for (let index = choices.length - 1; index >= 0; index -= 1) {
						if (choices[index].mcq_id === id) {
							choices.splice(index, 1);
						}
					}
					for (let index = attempts.length - 1; index >= 0; index -= 1) {
						if (attempts[index].mcq_id === id) {
							attempts.splice(index, 1);
						}
					}
					return { success: true };
				}

				return { success: false };
			},
		};
	}

	return {
		mcqs,
		choices,
		attempts,
		prepare(sql: string) {
			const normalizedSql = sql.replace(/\s+/g, " ").trim().toLowerCase();

			return {
				bind: (...args: unknown[]) => createStatement(normalizedSql, args),
				...createStatement(normalizedSql, []),
			};
		},
	} as unknown as D1Database & {
		mcqs: McqRow[];
		choices: McqChoiceRow[];
		attempts: McqAttemptRow[];
	};
}
