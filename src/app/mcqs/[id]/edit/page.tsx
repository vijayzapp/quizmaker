"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { McqForm } from "@/components/mcq/mcq-form";
import { Button } from "@/components/ui/button";
import { readStoredUserId } from "@/lib/client-user";
import type { Mcq, McqChoiceInput } from "@/lib/types/mcq";

export default function EditMcqPage() {
	const router = useRouter();
	const params = useParams<{ id: string }>();
	const [mcq, setMcq] = useState<Mcq | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [successMessage, setSuccessMessage] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		async function loadMcq() {
			setIsLoading(true);
			setError(null);

			try {
				const userId = readStoredUserId();
				if (!userId) {
					throw new Error("You must be signed in to edit this question.");
				}

				const response = await fetch(
					`/api/mcqs/${params.id}?userId=${encodeURIComponent(userId)}`,
				);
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

	async function handleSubmit(values: {
		name: string;
		questionText: string;
		choices: McqChoiceInput[];
	}) {
		setError(null);
		setSuccessMessage(null);
		setIsSubmitting(true);

		try {
			const userId = readStoredUserId();
			if (!userId) {
				throw new Error("You must be signed in to save this question.");
			}

			const response = await fetch(`/api/mcqs/${params.id}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					...values,
					userId,
				}),
			});
			const data = (await response.json()) as {
				success: boolean;
				mcq?: Mcq;
				error?: string;
			};

			if (!response.ok || !data.success || !data.mcq) {
				throw new Error(data.error ?? "Failed to update MCQ");
			}

			setMcq(data.mcq);
			setSuccessMessage("Question saved successfully.");
			window.scrollTo({ top: 0, behavior: "smooth" });
		} catch (submitError) {
			setError(
				submitError instanceof Error
					? submitError.message
					: "Failed to update MCQ",
			);
		} finally {
			setIsSubmitting(false);
		}
	}

	if (isLoading) {
		return (
			<div className="min-h-svh p-6 md:p-10">
				<div className="mx-auto w-full max-w-3xl">
					<Button
						className="mb-4"
						variant="outline"
						render={<Link href="/mcqs" />}
					>
						Back to list
					</Button>
					<p className="text-sm text-muted-foreground">Loading question...</p>
				</div>
			</div>
		);
	}

	if (error && !mcq) {
		return (
			<div className="min-h-svh p-6 md:p-10">
				<div className="mx-auto w-full max-w-3xl">
					<Button
						className="mb-4"
						variant="outline"
						render={<Link href="/mcqs" />}
					>
						Back to list
					</Button>
					<p className="text-sm text-destructive">{error}</p>
				</div>
			</div>
		);
	}

	if (!mcq) {
		return null;
	}

	return (
		<div className="min-h-svh w-full p-6 md:p-10">
			<div className="mx-auto w-full max-w-3xl">
				<Button
					className="mb-4"
					variant="outline"
					render={<Link href="/mcqs" />}
				>
					Back to list
				</Button>
				{successMessage ? (
					<p className="mb-4 text-sm font-medium text-green-600">
						{successMessage}
					</p>
				) : null}
				{error ? <p className="mb-4 text-sm text-destructive">{error}</p> : null}
				<McqForm
					key={mcq.updatedAt}
					isEdit
					initialValues={{
						name: mcq.name,
						questionText: mcq.questionText,
						choices: mcq.choices.map((choice) => ({
							choiceText: choice.choiceText,
							isCorrect: choice.isCorrect,
						})),
					}}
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
