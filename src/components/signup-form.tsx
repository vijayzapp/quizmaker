"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { isValidEmail } from "@/lib/auth-validation";
import { hashPasswordClient } from "@/lib/password-client";
import type { User } from "@/lib/types/user";

const USER_STORAGE_KEY = "quizmaker:user";

function saveUser(user: User) {
	sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function SignupForm({ ...props }: React.ComponentProps<typeof Card>) {
	const router = useRouter();
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);

		const formData = new FormData(event.currentTarget);
		const firstName = String(formData.get("firstName") ?? "").trim();
		const lastName = String(formData.get("lastName") ?? "").trim();
		const username = String(formData.get("username") ?? "").trim();
		const email = String(formData.get("email") ?? "").trim();
		const password = String(formData.get("password") ?? "");
		const confirmPassword = String(formData.get("confirmPassword") ?? "");

		if (!firstName || !lastName || !username || !email || !password) {
			setError("All fields are required.");
			return;
		}

		if (!isValidEmail(email)) {
			setError("Email format is invalid.");
			return;
		}

		if (password.length < 8) {
			setError("Password must be at least 8 characters long.");
			return;
		}

		if (password !== confirmPassword) {
			setError("Passwords do not match.");
			return;
		}

		setIsSubmitting(true);

		try {
			const hashedPassword = await hashPasswordClient(password);
			const response = await fetch("/api/auth/register", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					firstName,
					lastName,
					username,
					email,
					password: hashedPassword,
				}),
			});

			const data = (await response.json()) as {
				success: boolean;
				error?: string;
				user?: User;
			};

			if (!response.ok || !data.success || !data.user) {
				setError(data.error ?? "Registration failed.");
				return;
			}

			saveUser(data.user);
			router.push("/mcqs");
		} catch {
			setError("Registration failed.");
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<Card {...props}>
			<CardHeader>
				<CardTitle>Create an account</CardTitle>
				<CardDescription>
					Enter your information below to create your account
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={handleSubmit}>
					<FieldGroup>
						{error ? (
							<FieldError>{error}</FieldError>
						) : null}
						<Field>
							<FieldLabel htmlFor="firstName">First Name</FieldLabel>
							<Input
								id="firstName"
								name="firstName"
								type="text"
								placeholder="Jane"
								required
								autoComplete="given-name"
							/>
						</Field>
						<Field>
							<FieldLabel htmlFor="lastName">Last Name</FieldLabel>
							<Input
								id="lastName"
								name="lastName"
								type="text"
								placeholder="Smith"
								required
								autoComplete="family-name"
							/>
						</Field>
						<Field>
							<FieldLabel htmlFor="username">Username</FieldLabel>
							<Input
								id="username"
								name="username"
								type="text"
								placeholder="jsmith"
								required
								autoComplete="username"
							/>
						</Field>
						<Field>
							<FieldLabel htmlFor="email">Email</FieldLabel>
							<Input
								id="email"
								name="email"
								type="email"
								placeholder="m@example.com"
								required
								autoComplete="email"
							/>
							<FieldDescription>
								We&apos;ll use this to contact you. We will not share your email
								with anyone else.
							</FieldDescription>
						</Field>
						<Field>
							<FieldLabel htmlFor="password">Password</FieldLabel>
							<Input
								id="password"
								name="password"
								type="password"
								required
								autoComplete="new-password"
							/>
							<FieldDescription>
								Must be at least 8 characters long.
							</FieldDescription>
						</Field>
						<Field>
							<FieldLabel htmlFor="confirmPassword">Confirm Password</FieldLabel>
							<Input
								id="confirmPassword"
								name="confirmPassword"
								type="password"
								required
								autoComplete="new-password"
							/>
							<FieldDescription>Please confirm your password.</FieldDescription>
						</Field>
						<Field>
							<Button type="submit" disabled={isSubmitting}>
								Register
							</Button>
							<FieldDescription className="px-6 text-center">
								Already have an account?{" "}
								<Link href="/login" className="underline underline-offset-4">
									Sign in
								</Link>
							</FieldDescription>
						</Field>
					</FieldGroup>
				</form>
			</CardContent>
		</Card>
	);
}
