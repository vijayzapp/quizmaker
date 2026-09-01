export type McqRow = {
	id: string;
	name: string;
	question_text: string;
	created_by: string | null;
	created_at: string;
	updated_at: string;
};

export type McqChoiceRow = {
	id: string;
	mcq_id: string;
	choice_text: string;
	is_correct: number;
	sort_order: number;
	created_at: string;
	updated_at: string;
};

export type McqAttemptRow = {
	id: string;
	mcq_id: string;
	user_id: string;
	selected_choice_id: string;
	is_correct: number;
	created_at: string;
};

export type McqSummary = {
	id: string;
	name: string;
	questionText: string;
	createdAt: string;
	updatedAt: string;
};

export type McqChoice = {
	id: string;
	choiceText: string;
	isCorrect: boolean;
	sortOrder: number;
};

export type Mcq = {
	id: string;
	name: string;
	questionText: string;
	createdBy: string | null;
	createdAt: string;
	updatedAt: string;
	choices: McqChoice[];
};

export type McqChoiceInput = {
	choiceText: string;
	isCorrect: boolean;
};

export type CreateMcqInput = {
	name: string;
	questionText: string;
	createdBy?: string;
	choices: McqChoiceInput[];
};

export type UpdateMcqInput = CreateMcqInput;

export type RecordAttemptInput = {
	userId: string;
	selectedChoiceId: string;
};

export type McqAttempt = {
	id: string;
	mcqId: string;
	userId: string;
	selectedChoiceId: string;
	isCorrect: boolean;
	createdAt: string;
};
