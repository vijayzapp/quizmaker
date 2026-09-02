"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import type { Mcq } from "@/lib/types/mcq";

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

export default function PreviewMcqPage() {
	const params = useParams<{ id: string }>();
	const [mcq, setMcq] = useState<Mcq | null>(null);
	const [selectedChoiceId, setSelectedChoiceId] = useState<string>("");
	const [result, setResult] = useState<"correct" | "incorrect" | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		async function loadMcq() {
			setIsLoading(true);
			setError(null);

			try {
				const response = await fetch(`/api/mcqs/${params.id}`);
				const data = (await response.json()) as {
					success: boolean;
					mcq?: Mcq;
					error?: string;
				};

				if (!response.ok || !data.success || !data.mcq) {
					throw new Error(data.error ?? "MCQ not found");
				}

				setMcq(data.mcq);
			} catch (loadError) {
				setError(
					loadError instanceof Error ? loadError.message : "Failed to load MCQ",
				);
			} finally {
				setIsLoading(false);
			}
		}

		void loadMcq();
	}, [params.id]);

	async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!selectedChoiceId) {
			return;
		}

		const userId = readStoredUserId();
		if (!userId) {
			setError("You must be signed in to submit an answer.");
			return;
		}

		setIsSubmitting(true);
		setError(null);

		try {
			const response = await fetch(`/api/mcqs/attempt/${params.id}`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					userId,
					selectedChoiceId,
				}),
			});
			let data: {
				success: boolean;
				attempt?: { isCorrect: boolean };
				error?: string;
			};
			try {
				data = (await response.json()) as typeof data;
			} catch {
				throw new Error("Failed to submit answer");
			}

			if (!response.ok || !data.success || !data.attempt) {
				throw new Error(data.error ?? "Failed to submit answer");
			}

			setResult(data.attempt.isCorrect ? "correct" : "incorrect");
		} catch (submitError) {
			setError(
				submitError instanceof Error
					? submitError.message
					: "Failed to submit answer",
			);
		} finally {
			setIsSubmitting(false);
		}
	}

	if (isLoading) {
		return (
			<div className="min-h-svh p-6 md:p-10">
				<p className="text-sm text-muted-foreground">Loading preview...</p>
			</div>
		);
	}

	if (error && !mcq) {
		return (
			<div className="min-h-svh p-6 md:p-10">
				<p className="text-sm text-destructive">{error}</p>
			</div>
		);
	}

	if (!mcq) {
		return null;
	}

	return (
		<div className="min-h-svh w-full p-6 md:p-10">
			<div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
				<Card>
					<CardHeader>
						<CardTitle>{mcq.name}</CardTitle>
					</CardHeader>
					<CardContent className="space-y-6">
						<p className="text-base">{mcq.questionText}</p>

						<form className="space-y-4" onSubmit={handleSubmit}>
							<fieldset className="space-y-3" disabled={result !== null}>
								<legend className="text-sm font-medium">Choose an answer</legend>
								{mcq.choices.map((choice) => (
									<label
										key={choice.id}
										className="flex items-center gap-2 rounded-lg border p-3 text-sm"
									>
										<input
											type="radio"
											name="preview-choice"
											value={choice.id}
											checked={selectedChoiceId === choice.id}
											onChange={() => setSelectedChoiceId(choice.id)}
										/>
										{choice.choiceText}
									</label>
								))}
							</fieldset>

							{result === null ? (
								<Button type="submit" disabled={!selectedChoiceId || isSubmitting}>
									Submit answer
								</Button>
							) : (
								<p
									className={
										result === "correct"
											? "text-sm font-medium text-green-600"
											: "text-sm font-medium text-destructive"
									}
								>
									{result === "correct" ? "Correct!" : "Incorrect."}
								</p>
							)}
						</form>

						{error ? <p className="text-sm text-destructive">{error}</p> : null}
					</CardContent>
				</Card>

				<div className="flex gap-2">
					<Button render={<Link href="/mcqs" />}>Back to list</Button>
					<Button variant="outline" render={<Link href={`/mcqs/${mcq.id}/edit`} />}>
						Edit
					</Button>
				</div>
			</div>
		</div>
	);
}
