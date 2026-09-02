"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { McqForm } from "@/components/mcq/mcq-form";
import type { McqChoiceInput } from "@/lib/types/mcq";

const USER_STORAGE_KEY = "quizmaker:user";

type StoredUser = {
	id?: string;
};

function readStoredUserId(): string | undefined {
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

export default function NewMcqPage() {
	const router = useRouter();
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	async function handleSubmit(values: {
		name: string;
		questionText: string;
		choices: McqChoiceInput[];
	}) {
		setError(null);
		setIsSubmitting(true);

		try {
			const createdBy = readStoredUserId();
			const response = await fetch("/api/mcqs", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					...values,
					...(createdBy ? { createdBy } : {}),
				}),
			});
			const data = (await response.json()) as {
				success: boolean;
				error?: string;
			};

			if (!response.ok || !data.success) {
				throw new Error(data.error ?? "Failed to create MCQ");
			}

			router.push("/mcqs");
		} catch (submitError) {
			setError(
				submitError instanceof Error
					? submitError.message
					: "Failed to create MCQ",
			);
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<div className="min-h-svh w-full p-6 md:p-10">
			<div className="mx-auto w-full max-w-3xl">
				{error ? <p className="mb-4 text-sm text-destructive">{error}</p> : null}
				<McqForm
					onSubmit={handleSubmit}
					onCancel={() => router.push("/mcqs")}
				/>
				{isSubmitting ? (
					<p className="mt-2 text-sm text-muted-foreground">Saving...</p>
				) : null}
			</div>
		</div>
	);
}
