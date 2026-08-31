import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
	return (
		<div className="flex min-h-svh flex-col items-center justify-center gap-6 p-8">
			<div className="max-w-md space-y-2 text-center">
				<h1 className="text-3xl font-semibold tracking-tight">QuizMaker</h1>
				<p className="text-muted-foreground">
					Collaborative test bank for multiple-choice questions.
				</p>
			</div>
			<div className="flex gap-3">
				<Button render={<Link href="/login" />}>Log in</Button>
				<Button variant="outline" render={<Link href="/register" />}>
					Register
				</Button>
			</div>
		</div>
	);
}
