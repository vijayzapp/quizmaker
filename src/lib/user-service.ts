import { getCloudflareContext } from "@opennextjs/cloudflare";
import { hashPassword, verifyPassword as verifyStoredPassword } from "@/lib/password";
import type {
	AuthUser,
	CreateUserInput,
	UpdateUserInput,
	User,
	UserRow,
} from "@/lib/types/user";

function toPublicUser(row: UserRow): User {
	return {
		id: row.id,
		firstName: row.first_name,
		lastName: row.last_name,
		username: row.username,
		email: row.email,
		createdAt: row.created_at,
		updatedAt: row.updated_at,
	};
}

function toAuthUser(row: UserRow): AuthUser {
	return {
		...toPublicUser(row),
		password_hash: row.password_hash,
	};
}

export class UserService {
	constructor(private readonly db: D1Database) {}

	async createUser(input: CreateUserInput): Promise<User> {
		const passwordHash = await hashPassword(input.password);

		try {
			await this.db
				.prepare(
					`INSERT INTO users (first_name, last_name, username, email, password_hash)
           VALUES (?1, ?2, ?3, ?4, ?5)`,
				)
				.bind(
					input.firstName,
					input.lastName,
					input.username,
					input.email,
					passwordHash,
				)
				.run();
		} catch (error) {
			if (isUniqueConstraintError(error)) {
				throw new Error("Username or email already exists");
			}
			throw error;
		}

		const created = await this.getUserByUsername(input.username);
		if (!created) {
			throw new Error("Failed to create user");
		}

		return toPublicUser(created);
	}

	async getUserById(id: string): Promise<User | null> {
		const row = await this.fetchUserRow(
			"SELECT * FROM users WHERE id = ?1",
			id,
		);
		return row ? toPublicUser(row) : null;
	}

	async getUserByUsername(username: string): Promise<UserRow | null> {
		return this.fetchUserRow(
			"SELECT * FROM users WHERE username = ?1 COLLATE NOCASE",
			username,
		);
	}

	async getUserByEmail(email: string): Promise<UserRow | null> {
		return this.fetchUserRow(
			"SELECT * FROM users WHERE email = ?1 COLLATE NOCASE",
			email,
		);
	}

	async getUserByIdentifier(identifier: string): Promise<AuthUser | null> {
		const byUsername = await this.getUserByUsername(identifier);
		if (byUsername) {
			return toAuthUser(byUsername);
		}

		const byEmail = await this.getUserByEmail(identifier);
		return byEmail ? toAuthUser(byEmail) : null;
	}

	async updateUser(id: string, input: UpdateUserInput): Promise<User> {
		let passwordHash: string | undefined;
		if (input.password) {
			passwordHash = await hashPassword(input.password);
		}

		if (passwordHash) {
			await this.db
				.prepare(
					`UPDATE users SET
            first_name = ?1,
            last_name = ?2,
            username = ?3,
            email = ?4,
            password_hash = ?5,
            updated_at = CURRENT_TIMESTAMP
           WHERE id = ?6`,
				)
				.bind(
					input.firstName,
					input.lastName,
					input.username,
					input.email,
					passwordHash,
					id,
				)
				.run();
		} else {
			await this.db
				.prepare(
					`UPDATE users SET
            first_name = ?1,
            last_name = ?2,
            username = ?3,
            email = ?4,
            updated_at = CURRENT_TIMESTAMP
           WHERE id = ?5`,
				)
				.bind(
					input.firstName,
					input.lastName,
					input.username,
					input.email,
					id,
				)
				.run();
		}

		const updated = await this.getUserById(id);
		if (!updated) {
			throw new Error("User not found");
		}

		return updated;
	}

	async deleteUser(id: string): Promise<void> {
		await this.db.prepare("DELETE FROM users WHERE id = ?1").bind(id).run();
	}

	async verifyPassword(user: AuthUser, clientHashedPassword: string): Promise<boolean> {
		return verifyStoredPassword(user.password_hash, clientHashedPassword);
	}

	private async fetchUserRow(
		sql: string,
		value: string,
	): Promise<UserRow | null> {
		const result = await this.db.prepare(sql).bind(value).all<UserRow>();
		return result.results[0] ?? null;
	}
}

function isUniqueConstraintError(error: unknown): boolean {
	if (!(error instanceof Error)) {
		return false;
	}

	return /unique constraint failed/i.test(error.message);
}

export async function createUserService(): Promise<UserService> {
	const { env } = await getCloudflareContext();
	return new UserService(env.DB);
}
