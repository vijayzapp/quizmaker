"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Field,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { McqChoiceInput } from "@/lib/types/mcq";

const MIN_CHOICES = 2;
const MAX_CHOICES = 6;

type ChoiceRow = McqChoiceInput & { id: string };

type McqFormValues = {
	name: string;
	questionText: string;
	choices: McqChoiceInput[];
};

type McqFormProps = {
	onSubmit: (values: McqFormValues) => void | Promise<void>;
	onCancel: () => void;
	initialValues?: Partial<McqFormValues>;
	readOnlyFields?: {
		id?: string;
		createdAt?: string;
		updatedAt?: string;
	};
};

function createChoiceRow(
	choiceText = "",
	isCorrect = false,
): ChoiceRow {
	return {
		id: crypto.randomUUID(),
		choiceText,
		isCorrect,
	};
}

function formatTimestamp(value: string): string {
	if (value.includes("T")) {
		return value.replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
	}

	try {
		return new Date(value).toISOString();
	} catch {
		return value;
	}
}

function buildInitialChoices(choices?: McqChoiceInput[]): ChoiceRow[] {
	if (choices && choices.length > 0) {
		return choices.map((choice) =>
			createChoiceRow(choice.choiceText, choice.isCorrect),
		);
	}

	return [createChoiceRow(), createChoiceRow("", true)];
}

export function McqForm({
	onSubmit,
	onCancel,
	initialValues,
	readOnlyFields,
}: McqFormProps) {
	const [name, setName] = useState(initialValues?.name ?? "");
	const [questionText, setQuestionText] = useState(
		initialValues?.questionText ?? "",
	);
	const [choices, setChoices] = useState<ChoiceRow[]>(() =>
		buildInitialChoices(initialValues?.choices),
	);

	function handleAddChoice() {
		if (choices.length >= MAX_CHOICES) {
			return;
		}
		setChoices((current) => [...current, createChoiceRow()]);
	}

	function handleRemoveChoice(index: number) {
		if (choices.length <= MIN_CHOICES) {
			return;
		}
		setChoices((current) => current.filter((_, rowIndex) => rowIndex !== index));
	}

	function handleCorrectChange(index: number) {
		setChoices((current) =>
			current.map((choice, rowIndex) => ({
				...choice,
				isCorrect: rowIndex === index,
			})),
		);
	}

	function handleChoiceTextChange(index: number, value: string) {
		setChoices((current) =>
			current.map((choice, rowIndex) =>
				rowIndex === index ? { ...choice, choiceText: value } : choice,
			),
		);
	}

	async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		await onSubmit({
			name: name.trim(),
			questionText: questionText.trim(),
			choices: choices.map(({ choiceText, isCorrect }) => ({
				choiceText,
				isCorrect,
			})),
		});
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle>
					{readOnlyFields ? "Edit MCQ Question" : "Create MCQ Question"}
				</CardTitle>
			</CardHeader>
			<CardContent>
				<form onSubmit={handleSubmit}>
					<FieldGroup>
						{readOnlyFields?.id ? (
							<Field>
								<FieldLabel>ID</FieldLabel>
								<p className="text-sm">{readOnlyFields.id}</p>
							</Field>
						) : null}

						<Field>
							<FieldLabel htmlFor="mcq-name">Name</FieldLabel>
							<Input
								id="mcq-name"
								value={name}
								onChange={(event) => setName(event.target.value)}
								required
							/>
						</Field>

						<Field>
							<FieldLabel htmlFor="mcq-question-text">Question text</FieldLabel>
							<textarea
								id="mcq-question-text"
								value={questionText}
								onChange={(event) => setQuestionText(event.target.value)}
								required
								rows={4}
								className={cn(
									"flex min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
								)}
							/>
						</Field>

						{readOnlyFields?.createdAt ? (
							<Field>
								<FieldLabel>Created at</FieldLabel>
								<p className="text-sm text-muted-foreground">
									{formatTimestamp(readOnlyFields.createdAt)}
								</p>
							</Field>
						) : null}

						{readOnlyFields?.updatedAt ? (
							<Field>
								<FieldLabel>Updated at</FieldLabel>
								<p className="text-sm text-muted-foreground">
									{formatTimestamp(readOnlyFields.updatedAt)}
								</p>
							</Field>
						) : null}

						<div className="space-y-4">
							<div className="flex items-center justify-between">
								<h2 className="text-sm font-medium">Choices</h2>
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={handleAddChoice}
									disabled={choices.length >= MAX_CHOICES}
								>
									Add choice
								</Button>
							</div>

							{choices.map((choice, index) => (
								<div
									key={choice.id}
									className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_auto_auto]"
								>
									<Field>
										<FieldLabel htmlFor={`choice-text-${choice.id}`}>
											Choice text
										</FieldLabel>
										<Input
											id={`choice-text-${choice.id}`}
											value={choice.choiceText}
											onChange={(event) =>
												handleChoiceTextChange(index, event.target.value)
											}
											required
										/>
									</Field>

									<Field className="flex items-end">
										<label className="flex items-center gap-2 text-sm">
											<input
												type="radio"
												name="correct-choice"
												checked={choice.isCorrect}
												onChange={() => handleCorrectChange(index)}
												aria-label={`Correct answer for choice ${index + 1}`}
											/>
											Correct
										</label>
									</Field>

									<Field className="flex items-end">
										<Button
											type="button"
											variant="outline"
											size="sm"
											onClick={() => handleRemoveChoice(index)}
											disabled={choices.length <= MIN_CHOICES}
											aria-label="Remove choice"
										>
											Remove choice
										</Button>
									</Field>
								</div>
							))}
						</div>

						<div className="flex gap-2">
							<Button type="submit">Save</Button>
							<Button type="button" variant="outline" onClick={onCancel}>
								Cancel
							</Button>
						</div>
					</FieldGroup>
				</form>
			</CardContent>
		</Card>
	);
}
