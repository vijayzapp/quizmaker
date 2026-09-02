"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { McqForm } from "@/components/mcq/mcq-form";
import type { Mcq, McqChoiceInput } from "@/lib/types/mcq";

export default function EditMcqPage() {
	const router = useRouter();
	const params = useParams<{ id: string }>();
	const [mcq, setMcq] = useState<Mcq | null>(null);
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

	async function handleSubmit(values: {
		name: string;
		questionText: string;
		choices: McqChoiceInput[];
	}) {
		setError(null);
		setIsSubmitting(true);

		try {
			const response = await fetch(`/api/mcqs/${params.id}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(values),
			});
			const data = (await response.json()) as {
				success: boolean;
				error?: string;
			};

			if (!response.ok || !data.success) {
				throw new Error(data.error ?? "Failed to update MCQ");
			}

			router.push("/mcqs");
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
				<p className="text-sm text-muted-foreground">Loading question...</p>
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
			<div className="mx-auto w-full max-w-3xl">
				{error ? <p className="mb-4 text-sm text-destructive">{error}</p> : null}
				<McqForm
					initialValues={{
						name: mcq.name,
						questionText: mcq.questionText,
						choices: mcq.choices.map((choice) => ({
							choiceText: choice.choiceText,
							isCorrect: choice.isCorrect,
						})),
					}}
					readOnlyFields={{
						id: mcq.id,
						createdAt: mcq.createdAt,
						updatedAt: mcq.updatedAt,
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
