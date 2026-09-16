import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export const COMPETENCY_ID = "math.place-value.understanding";

export type QuestionKind = "digit-value" | "compose";

export interface QuestionOption {
  id: string;
  label: string;
}

/**
 * "digit-value": what is the value of one named digit within a generated number (e.g. "What is
 * the value of the tens digit in 47?"). "compose": which number matches a described place-value
 * breakdown (e.g. "Which number has 4 tens and 7 units?"). Chosen randomly per question.
 */
export interface PlaceValueUnderstandingQuestion extends Question {
  grade: Grade;
  kind: QuestionKind;
  prompt: string;
  options: QuestionOption[];
  correctOptionId: string;
}

export interface PlaceValueUnderstandingSession {
  grade: Grade;
  questions: PlaceValueUnderstandingQuestion[];
}
