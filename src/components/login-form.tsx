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
import { cn } from "@/lib/utils";
import { hashPasswordClient } from "@/lib/password-client";
import type { User } from "@/lib/types/user";

const USER_STORAGE_KEY = "quizmaker:user";

function saveUser(user: User) {
	sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function LoginForm({
	className,
	...props
}: React.ComponentProps<"div">) {
	const router = useRouter();
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);

		const formData = new FormData(event.currentTarget);
		const identifier = String(formData.get("identifier") ?? "").trim();
		const password = String(formData.get("password") ?? "");

		if (!identifier || !password) {
			setError("Identifier and password are required.");
			return;
		}

		setIsSubmitting(true);

		try {
			const hashedPassword = await hashPasswordClient(password);
			const response = await fetch("/api/auth/login", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					identifier,
					password: hashedPassword,
				}),
			});

			const data = (await response.json()) as {
				success: boolean;
				error?: string;
				user?: User;
			};

			if (!response.ok || !data.success || !data.user) {
				setError(data.error ?? "Invalid username or password");
				return;
			}

			saveUser(data.user);
			router.push("/mcqs");
		} catch {
			setError("Invalid username or password");
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<div className={cn("flex flex-col gap-6", className)} {...props}>
			<Card>
				<CardHeader>
					<CardTitle>Login to your account</CardTitle>
					<CardDescription>
						Enter your username or email below to login to your account
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit}>
						<FieldGroup>
							{error ? (
								<FieldError>{error}</FieldError>
							) : null}
							<Field>
								<FieldLabel htmlFor="identifier">Username or Email</FieldLabel>
								<Input
									id="identifier"
									name="identifier"
									type="text"
									placeholder="jsmith or m@example.com"
									required
									autoComplete="username"
								/>
							</Field>
							<Field>
								<FieldLabel htmlFor="password">Password</FieldLabel>
								<Input
									id="password"
									name="password"
									type="password"
									required
									autoComplete="current-password"
								/>
							</Field>
							<Field>
								<Button type="submit" disabled={isSubmitting}>
									Log in
								</Button>
								<FieldDescription className="text-center">
									Don&apos;t have an account?{" "}
									<Link href="/register" className="underline underline-offset-4">
										Sign up
									</Link>
								</FieldDescription>
							</Field>
						</FieldGroup>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
