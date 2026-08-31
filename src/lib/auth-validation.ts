const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
	return EMAIL_PATTERN.test(email);
}

export function isNonEmptyString(value: unknown): value is string {
	return typeof value === "string" && value.trim().length > 0;
}

function getErrorMessage(error: unknown): string {
	if (error instanceof Error) {
		return error.message;
	}
	if (typeof error === "string") {
		return error;
	}
	if (typeof error === "object" && error !== null && "message" in error) {
		const message = (error as { message?: unknown }).message;
		if (typeof message === "string") {
			return message;
		}
	}
	return String(error);
}

export function isUniqueConstraintError(error: unknown): boolean {
	const message = getErrorMessage(error);

	return (
		/unique constraint failed/i.test(message) ||
		/already exists/i.test(message) ||
		/SQLITE_CONSTRAINT_UNIQUE/i.test(message)
	);
}
