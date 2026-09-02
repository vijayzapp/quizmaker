import { validateAttemptInput } from "@/lib/mcq-validation";
import { createMcqService } from "@/lib/mcq-service";

type AttemptBody = {
	userId?: unknown;
	selectedChoiceId?: unknown;
};

type RouteContext = {
	params: Promise<{ id: string }>;
};

function isNotFoundError(error: unknown): boolean {
	return error instanceof Error && /not found/i.test(error.message);
}

function isInvalidChoiceError(error: unknown): boolean {
	return (
		error instanceof Error &&
		/choice|belong|invalid/i.test(error.message)
	);
}

export async function POST(request: Request, context: RouteContext) {
	try {
		const { id } = await context.params;
		const body = (await request.json()) as AttemptBody;
		const validationError = validateAttemptInput(
			body.userId,
			body.selectedChoiceId,
		);
		if (validationError) {
			return Response.json(
				{ success: false, error: validationError },
				{ status: 400 },
			);
		}

		const mcqService = await createMcqService();
		const attempt = await mcqService.recordAttempt(id, {
			userId: body.userId as string,
			selectedChoiceId: body.selectedChoiceId as string,
		});

		return Response.json({ success: true, attempt }, { status: 201 });
	} catch (error) {
		if (isNotFoundError(error)) {
			return Response.json(
				{ success: false, error: "MCQ not found" },
				{ status: 404 },
			);
		}

		if (isInvalidChoiceError(error)) {
			return Response.json(
				{ success: false, error: "Selected choice does not belong to this MCQ" },
				{ status: 400 },
			);
		}

		return Response.json(
			{ success: false, error: "Failed to record attempt" },
			{ status: 500 },
		);
	}
}
