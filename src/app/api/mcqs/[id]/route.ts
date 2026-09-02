import { validateMcqInput } from "@/lib/mcq-validation";
import { createMcqService } from "@/lib/mcq-service";
import type { McqChoiceInput } from "@/lib/types/mcq";

type UpdateMcqBody = {
	name?: unknown;
	questionText?: unknown;
	choices?: unknown;
};

type RouteContext = {
	params: Promise<{ id: string }>;
};

function parseUpdateMcqBody(body: UpdateMcqBody) {
	return {
		name: body.name,
		questionText: body.questionText,
		choices: body.choices as McqChoiceInput[] | undefined,
	};
}

function isNotFoundError(error: unknown): boolean {
	return error instanceof Error && /not found/i.test(error.message);
}

export async function GET(_request: Request, context: RouteContext) {
	try {
		const { id } = await context.params;
		const mcqService = await createMcqService();
		const mcq = await mcqService.getMcqById(id);

		if (!mcq) {
			return Response.json(
				{ success: false, error: "MCQ not found" },
				{ status: 404 },
			);
		}

		return Response.json({ success: true, mcq }, { status: 200 });
	} catch {
		return Response.json(
			{ success: false, error: "Failed to fetch MCQ" },
			{ status: 500 },
		);
	}
}

export async function PUT(request: Request, context: RouteContext) {
	try {
		const { id } = await context.params;
		const body = parseUpdateMcqBody((await request.json()) as UpdateMcqBody);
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

		const mcqService = await createMcqService();
		const mcq = await mcqService.updateMcq(id, {
			name: body.name as string,
			questionText: body.questionText as string,
			choices: body.choices as McqChoiceInput[],
		});

		return Response.json({ success: true, mcq }, { status: 200 });
	} catch (error) {
		if (isNotFoundError(error)) {
			return Response.json(
				{ success: false, error: "MCQ not found" },
				{ status: 404 },
			);
		}

		return Response.json(
			{ success: false, error: "Failed to update MCQ" },
			{ status: 500 },
		);
	}
}

export async function DELETE(_request: Request, context: RouteContext) {
	try {
		const { id } = await context.params;
		const mcqService = await createMcqService();
		await mcqService.deleteMcq(id);

		return Response.json({ success: true }, { status: 200 });
	} catch (error) {
		if (isNotFoundError(error)) {
			return Response.json(
				{ success: false, error: "MCQ not found" },
				{ status: 404 },
			);
		}

		return Response.json(
			{ success: false, error: "Failed to delete MCQ" },
			{ status: 500 },
		);
	}
}
