export function parseUserId(value: unknown): string | null {
	return typeof value === "string" && value.trim().length > 0
		? value.trim()
		: null;
}

export function parseUserIdFromQuery(request: Request): string | null {
	const { searchParams } = new URL(request.url);
	return parseUserId(searchParams.get("userId"));
}
