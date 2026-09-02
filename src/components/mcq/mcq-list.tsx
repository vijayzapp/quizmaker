"use client";

import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { McqSummary } from "@/lib/types/mcq";
import { cn } from "@/lib/utils";

type McqListProps = {
	mcqs: McqSummary[];
	onEdit: (id: string) => void;
	onPreview: (id: string) => void;
	onDelete: (id: string) => void;
};

export function McqList({
	mcqs,
	onEdit,
	onPreview,
	onDelete,
}: McqListProps) {
	const [pendingDelete, setPendingDelete] = useState<McqSummary | null>(null);
	const [openMenuId, setOpenMenuId] = useState<string | null>(null);

	if (mcqs.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">
				No questions yet. Create your first MCQ to get started.
			</p>
		);
	}

	return (
		<>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Name</TableHead>
						<TableHead>Question text</TableHead>
						<TableHead className="w-12 text-right">Actions</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{mcqs.map((mcq) => (
						<TableRow key={mcq.id}>
							<TableCell className="font-medium">{mcq.name}</TableCell>
							<TableCell className="max-w-md truncate">
								{mcq.questionText}
							</TableCell>
							<TableCell className="text-right">
								<DropdownMenu
									open={openMenuId === mcq.id}
									onOpenChange={(open) => {
										if (!open) {
											setOpenMenuId(null);
										}
									}}
								>
									<DropdownMenuTrigger
										className={cn(
											buttonVariants({ variant: "ghost", size: "icon-sm" }),
										)}
										aria-label={`Actions for ${mcq.name}`}
										onClick={() => {
											setOpenMenuId((current) =>
												current === mcq.id ? null : mcq.id,
											);
										}}
									>
										<MoreHorizontal />
									</DropdownMenuTrigger>
									<DropdownMenuContent align="end">
										<DropdownMenuItem
											onClick={() => {
												setOpenMenuId(null);
												onEdit(mcq.id);
											}}
										>
											Edit
										</DropdownMenuItem>
										<DropdownMenuItem
											onClick={() => {
												setOpenMenuId(null);
												onPreview(mcq.id);
											}}
										>
											Preview
										</DropdownMenuItem>
										<DropdownMenuItem
											variant="destructive"
											onClick={() => {
												setOpenMenuId(null);
												setPendingDelete(mcq);
											}}
										>
											Delete
										</DropdownMenuItem>
									</DropdownMenuContent>
								</DropdownMenu>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>

			<Dialog
				open={pendingDelete !== null}
				onOpenChange={(open) => {
					if (!open) {
						setPendingDelete(null);
					}
				}}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Delete question?</DialogTitle>
						<DialogDescription>
							This will permanently delete &quot;{pendingDelete?.name}&quot; and
							all of its choices and attempts.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setPendingDelete(null)}
						>
							Cancel
						</Button>
						<Button
							type="button"
							variant="destructive"
							onClick={() => {
								if (pendingDelete) {
									onDelete(pendingDelete.id);
									setPendingDelete(null);
								}
							}}
						>
							Delete
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
