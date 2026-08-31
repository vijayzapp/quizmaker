type UserRow = {
	id: string;
	first_name: string;
	last_name: string;
	username: string;
	email: string;
	password_hash: string;
	created_at: string;
	updated_at: string;
};

function generateId(): string {
	return crypto.randomUUID().replace(/-/g, "");
}

function normalizeIdentifier(value: string): string {
	return value.toLowerCase();
}

export function createMockD1() {
	const users: UserRow[] = [];

	const findByUsername = (username: string) =>
		users.find(
			(user) => normalizeIdentifier(user.username) === normalizeIdentifier(username),
		);

	const findByEmail = (email: string) =>
		users.find(
			(user) => normalizeIdentifier(user.email) === normalizeIdentifier(email),
		);

	const findById = (id: string) => users.find((user) => user.id === id);

	return {
		users,
		prepare(sql: string) {
			const normalizedSql = sql.replace(/\s+/g, " ").trim().toLowerCase();

			return {
				bind: (...args: unknown[]) => ({
					async all<T>() {
						if (normalizedSql.includes("from users where username")) {
							const user = findByUsername(String(args[0]));
							return { results: user ? [user as T] : [] };
						}

						if (normalizedSql.includes("from users where email")) {
							const user = findByEmail(String(args[0]));
							return { results: user ? [user as T] : [] };
						}

						if (
							normalizedSql.includes("from users where username") &&
							normalizedSql.includes("or email")
						) {
							const identifier = String(args[0]);
							const user =
								findByUsername(identifier) ?? findByEmail(identifier);
							return { results: user ? [user as T] : [] };
						}

						if (normalizedSql.includes("from users where id")) {
							const user = findById(String(args[0]));
							return { results: user ? [user as T] : [] };
						}

						return { results: [] as T[] };
					},
					async run() {
						if (normalizedSql.startsWith("insert into users")) {
							const now = new Date().toISOString();
							const row: UserRow = {
								id: generateId(),
								first_name: String(args[0]),
								last_name: String(args[1]),
								username: String(args[2]),
								email: String(args[3]),
								password_hash: String(args[4]),
								created_at: now,
								updated_at: now,
							};

							if (
								findByUsername(row.username) ||
								findByEmail(row.email)
							) {
								throw new Error("UNIQUE constraint failed");
							}

							users.push(row);
							return { success: true };
						}

						if (normalizedSql.startsWith("update users set")) {
							const id = String(args.at(-1));
							const user = findById(id);
							if (!user) {
								return { success: false };
							}

							user.first_name = String(args[0]);
							user.last_name = String(args[1]);
							user.username = String(args[2]);
							user.email = String(args[3]);
							if (args[4] !== undefined && args[4] !== null) {
								user.password_hash = String(args[4]);
							}
							user.updated_at = new Date().toISOString();
							return { success: true };
						}

						if (normalizedSql.startsWith("delete from users")) {
							const index = users.findIndex(
								(user) => user.id === String(args[0]),
							);
							if (index >= 0) {
								users.splice(index, 1);
							}
							return { success: true };
						}

						return { success: false };
					},
				}),
			};
		},
	} as unknown as D1Database;
}
