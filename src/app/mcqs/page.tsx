"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { McqList } from "@/components/mcq/mcq-list";
import { Button } from "@/components/ui/button";
import { readStoredUserId, readStoredUserName } from "@/lib/client-user";
import type { McqSummary } from "@/lib/types/mcq";

export default function McqsPage() {
	const router = useRouter();
	const [userName] = useState(readStoredUserName);
	const [mcqs, setMcqs] = useState<McqSummary[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const loadMcqs = useCallback(async () => {
		setError(null);

		const userId = readStoredUserId();
		if (!userId) {
			setError("You must be signed in to view your questions.");
			setMcqs([]);
			return;
		}

		try {
			const response = await fetch(
				`/api/mcqs?userId=${encodeURIComponent(userId)}`,
			);
			const data = (await response.json()) as {
				success: boolean;
				mcqs?: McqSummary[];
				error?: string;
			};

			if (!response.ok || !data.success || !data.mcqs) {
				throw new Error(data.error ?? "Failed to load MCQs");
			}

			setMcqs(data.mcqs);
		} catch (loadError) {
			setError(
				loadError instanceof Error ? loadError.message : "Failed to load MCQs",
			);
		}
	}, []);

	useEffect(() => {
		let cancelled = false;

		void (async () => {
			const userId = readStoredUserId();
			if (!userId) {
				if (!cancelled) {
					setError("You must be signed in to view your questions.");
					setIsLoading(false);
				}
				return;
			}

			try {
				const response = await fetch(
					`/api/mcqs?userId=${encodeURIComponent(userId)}`,
				);
				const data = (await response.json()) as {
					success: boolean;
					mcqs?: McqSummary[];
					error?: string;
				};

				if (cancelled) {
					return;
				}

				if (!response.ok || !data.success || !data.mcqs) {
					throw new Error(data.error ?? "Failed to load MCQs");
				}

				setMcqs(data.mcqs);
			} catch (loadError) {
				if (!cancelled) {
					setError(
						loadError instanceof Error
							? loadError.message
							: "Failed to load MCQs",
					);
				}
			} finally {
				if (!cancelled) {
					setIsLoading(false);
				}
			}
		})();

		return () => {
			cancelled = true;
		};
	}, []);

	async function handleLogout() {
		await fetch("/api/auth/logout", { method: "POST" });
		sessionStorage.removeItem("quizmaker:user");
		router.push("/login");
	}

	async function handleDelete(id: string) {
		const userId = readStoredUserId();
		if (!userId) {
			setError("You must be signed in to delete questions.");
			return;
		}

		const response = await fetch(
			`/api/mcqs/${id}?userId=${encodeURIComponent(userId)}`,
			{ method: "DELETE" },
		);
		const data = (await response.json()) as { success: boolean };

		if (response.ok && data.success) {
			await loadMcqs();
		}
	}

	return (
		<div className="min-h-svh w-full p-6 md:p-10">
			<div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<h1 className="font-heading text-xl font-medium">MCQ Test Bank</h1>
						{userName ? (
							<p className="text-sm text-muted-foreground">
								Signed in as <span className="font-medium">{userName}</span>
							</p>
						) : null}
					</div>
					<div className="flex gap-2">
						<Button type="button" onClick={() => router.push("/mcqs/new")}>
							Create new question
						</Button>
						<Button type="button" variant="outline" onClick={handleLogout}>
							Log out
						</Button>
					</div>
				</div>

				{error ? <p className="text-sm text-destructive">{error}</p> : null}
				{isLoading ? (
					<p className="text-sm text-muted-foreground">Loading questions...</p>
				) : (
					<McqList
						mcqs={mcqs}
						onEdit={(id) => router.push(`/mcqs/${id}/edit`)}
						onPreview={(id) => router.push(`/mcqs/${id}/preview`)}
						onDelete={handleDelete}
					/>
				)}
			</div>
		</div>
	);
}
