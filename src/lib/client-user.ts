export const USER_STORAGE_KEY = "quizmaker:user";

export type StoredUser = {
	id?: string;
	firstName?: string;
	lastName?: string;
};

export function readStoredUserId(): string | undefined {
	if (typeof window === "undefined") {
		return undefined;
	}

	try {
		const stored = sessionStorage.getItem(USER_STORAGE_KEY);
		if (!stored) {
			return undefined;
		}

		const user = JSON.parse(stored) as StoredUser;
		return user.id;
	} catch {
		return undefined;
	}
}

export function readStoredUserName(): string | null {
	if (typeof window === "undefined") {
		return null;
	}

	try {
		const stored = sessionStorage.getItem(USER_STORAGE_KEY);
		if (!stored) {
			return null;
		}

		const user = JSON.parse(stored) as StoredUser;
		if (!user.firstName && !user.lastName) {
			return null;
		}

		return `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
	} catch {
		return null;
	}
}
