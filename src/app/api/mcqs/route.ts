import { validateMcqInput } from "@/lib/mcq-validation";
import { createMcqService } from "@/lib/mcq-service";
import { parseUserIdFromQuery } from "@/lib/mcq-request";
import type { McqChoiceInput } from "@/lib/types/mcq";

type CreateMcqBody = {
	name?: unknown;
	questionText?: unknown;
	createdBy?: unknown;
	choices?: unknown;
};

function parseCreateMcqBody(body: CreateMcqBody) {
	return {
		name: body.name,
		questionText: body.questionText,
		createdBy:
			typeof body.createdBy === "string" && body.createdBy.trim().length > 0
				? body.createdBy
				: undefined,
		choices: body.choices as McqChoiceInput[] | undefined,
	};
}

export async function GET(request: Request) {
	try {
		const userId = parseUserIdFromQuery(request);
		if (!userId) {
			return Response.json(
				{ success: false, error: "User id is required" },
				{ status: 400 },
			);
		}

		const mcqService = await createMcqService();
		const mcqs = await mcqService.listMcqs(userId);

		return Response.json({ success: true, mcqs }, { status: 200 });
	} catch {
		return Response.json(
			{ success: false, error: "Failed to list MCQs" },
			{ status: 500 },
		);
	}
}

export async function POST(request: Request) {
	try {
		const body = parseCreateMcqBody((await request.json()) as CreateMcqBody);
		const validationError = validateMcqInput(
			body.name,
			body.questionText,
			body.choices,
		);
		if (validationError) {
			return Response.json(
				{ success: false, error: validationError },
				{ status: 400 },
			);
		}

		if (!body.createdBy) {
			return Response.json(
				{ success: false, error: "User id is required" },
				{ status: 400 },
			);
		}

		const mcqService = await createMcqService();
		const mcq = await mcqService.createMcq({
			name: body.name as string,
			questionText: body.questionText as string,
			createdBy: body.createdBy,
			choices: body.choices as McqChoiceInput[],
		});

		return Response.json({ success: true, mcq }, { status: 201 });
	} catch {
		return Response.json(
			{ success: false, error: "Failed to create MCQ" },
			{ status: 500 },
		);
	}
}
