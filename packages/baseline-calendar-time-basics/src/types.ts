import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1;

export const DAY_ORDER_COMPETENCY_ID = "math.time.baseline-day-order";
export const DAYS_OF_WEEK_COMPETENCY_ID = "math.time.baseline-days-of-week";

export interface QuestionOption {
  id: string;
  label: string;
}

/** Knows the order of the day: morning/afternoon/evening/night (spec FR-002). */
export interface DayOrderQuestion extends Question {
  kind: "day-order";
  grade: Grade;
  competencyId: typeof DAY_ORDER_COMPETENCY_ID;
  prompt: string;
  options: [QuestionOption, QuestionOption];
  correctOptionId: string;
}

/** Names the days of the week, in order (spec FR-002). */
export interface DaysOfWeekQuestion extends Question {
  kind: "days-of-week";
  grade: Grade;
  competencyId: typeof DAYS_OF_WEEK_COMPETENCY_ID;
  prompt: string;
  options: [QuestionOption, QuestionOption];
  correctOptionId: string;
}

export type CalendarTimeBasicsQuestion = DayOrderQuestion | DaysOfWeekQuestion;

export interface CalendarTimeBasicsSession {
  grade: Grade;
  questions: CalendarTimeBasicsQuestion[];
}
