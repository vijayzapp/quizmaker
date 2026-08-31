import { createUserService } from "@/lib/user-service";
import { isNonEmptyString } from "@/lib/auth-validation";
import type { User } from "@/lib/types/user";

type LoginBody = {
	identifier?: unknown;
	password?: unknown;
};

function toAuthResponseUser(user: User) {
	return {
		id: user.id,
		firstName: user.firstName,
		lastName: user.lastName,
		username: user.username,
		email: user.email,
	};
}

export async function POST(request: Request) {
	try {
		const body = (await request.json()) as LoginBody;

		if (!isNonEmptyString(body.identifier) || !isNonEmptyString(body.password)) {
			return Response.json(
				{ success: false, error: "Identifier and password are required" },
				{ status: 400 },
			);
		}

		const userService = await createUserService();
		const user = await userService.getUserByIdentifier(body.identifier);

		if (!user) {
			return Response.json(
				{ success: false, error: "Invalid username or password" },
				{ status: 401 },
			);
		}

		const validPassword = await userService.verifyPassword(
			user,
			body.password,
		);

		if (!validPassword) {
			return Response.json(
				{ success: false, error: "Invalid username or password" },
				{ status: 401 },
			);
		}

		return Response.json(
			{ success: true, user: toAuthResponseUser(user) },
			{ status: 200 },
		);
	} catch {
		return Response.json(
			{ success: false, error: "Login failed" },
			{ status: 500 },
		);
	}
}
