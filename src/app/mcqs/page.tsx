"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
} from "@/components/ui/card";

const USER_STORAGE_KEY = "quizmaker:user";

type StoredUser = {
	firstName: string;
	lastName: string;
};

function readStoredUserName(): string | null {
	if (typeof window === "undefined") {
		return null;
	}

	try {
		const stored = sessionStorage.getItem(USER_STORAGE_KEY);
		if (!stored) {
			return null;
		}

		const user = JSON.parse(stored) as StoredUser;
		return `${user.firstName} ${user.lastName}`.trim();
	} catch {
		return null;
	}
}

export default function McqsPage() {
	const router = useRouter();
	const [userName] = useState(readStoredUserName);

	async function handleLogout() {
		await fetch("/api/auth/logout", { method: "POST" });
		sessionStorage.removeItem(USER_STORAGE_KEY);
		router.push("/login");
	}

	return (
		<div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
			<div className="w-full max-w-lg">
				<Card>
					<CardHeader>
						<h1 className="font-heading text-base leading-snug font-medium group-data-[size=sm]/card:text-sm">
							MCQ Test Bank
						</h1>
						<CardDescription>
							MCQ creation and collaboration features are coming in the next
							sprint.
						</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-4">
						{userName ? (
							<p className="text-sm text-muted-foreground">
								Signed in as <span className="font-medium">{userName}</span>
							</p>
						) : null}
						<Button type="button" variant="outline" onClick={handleLogout}>
							Log out
						</Button>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
