import { createUserService } from "@/lib/user-service";
import { isNonEmptyString, isUniqueConstraintError, isValidEmail } from "@/lib/auth-validation";
import type { User } from "@/lib/types/user";

type RegisterBody = {
	firstName?: unknown;
	lastName?: unknown;
	username?: unknown;
	email?: unknown;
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

function validateRegisterBody(body: RegisterBody): string | null {
	if (!isNonEmptyString(body.firstName)) {
		return "First name is required";
	}
	if (!isNonEmptyString(body.lastName)) {
		return "Last name is required";
	}
	if (!isNonEmptyString(body.username)) {
		return "Username is required";
	}
	if (!isNonEmptyString(body.email)) {
		return "Email is required";
	}
	if (!isValidEmail(body.email)) {
		return "Email format is invalid";
	}
	if (!isNonEmptyString(body.password)) {
		return "Password is required";
	}
	return null;
}

export async function POST(request: Request) {
	try {
		const body = (await request.json()) as RegisterBody;
		const validationError = validateRegisterBody(body);
		if (validationError) {
			return Response.json(
				{ success: false, error: validationError },
				{ status: 400 },
			);
		}

		const userService = await createUserService();
		const user = await userService.createUser({
			firstName: body.firstName as string,
			lastName: body.lastName as string,
			username: body.username as string,
			email: body.email as string,
			password: body.password as string,
		});

		return Response.json(
			{ success: true, user: toAuthResponseUser(user) },
			{ status: 201 },
		);
	} catch (error) {
		if (isUniqueConstraintError(error)) {
			return Response.json(
				{ success: false, error: "Username or email already exists" },
				{ status: 409 },
			);
		}

		return Response.json(
			{ success: false, error: "Registration failed" },
			{ status: 500 },
		);
	}
}
