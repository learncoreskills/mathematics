import { createRng, randInt } from "./rng.js";
import {
  DAYS_OF_WEEK_COMPETENCY_ID,
  DAY_ORDER_COMPETENCY_ID,
  type CalendarTimeBasicsQuestion,
  type Grade,
} from "./types.js";

const DAY_PARTS = ["morning", "afternoon", "evening", "night"];
const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function isValidGrade(grade: unknown): grade is Grade {
  return grade === "P" || grade === 1;
}

/** Picks two distinct indices into `items`, returns them in the order the RNG chose them. */
function pickTwoIndices(rng: () => number, length: number): [number, number] {
  const i = randInt(rng, 0, length - 1);
  let j = randInt(rng, 0, length - 1);
  while (j === i) {
    j = randInt(rng, 0, length - 1);
  }
  return [i, j];
}

function generateDayOrder(grade: Grade, seed: number, rng: () => number): CalendarTimeBasicsQuestion {
  const [i, j] = pickTwoIndices(rng, DAY_PARTS.length);
  const correctIndex = Math.min(i, j);
  const optionA = { id: "a", label: DAY_PARTS[i]! };
  const optionB = { id: "b", label: DAY_PARTS[j]! };
  return {
    id: `baseline-calendar-time-basics-day-order-${grade}-${seed}`,
    kind: "day-order",
    grade,
    competencyId: DAY_ORDER_COMPETENCY_ID,
    prompt: "Which comes first in the day?",
    options: [optionA, optionB],
    correctOptionId: correctIndex === i ? "a" : "b",
  };
}

function generateDaysOfWeek(
  grade: Grade,
  seed: number,
  rng: () => number,
): CalendarTimeBasicsQuestion {
  const [i, j] = pickTwoIndices(rng, DAYS_OF_WEEK.length);
  const correctIndex = Math.min(i, j);
  const optionA = { id: "a", label: DAYS_OF_WEEK[i]! };
  const optionB = { id: "b", label: DAYS_OF_WEEK[j]! };
  return {
    id: `baseline-calendar-time-basics-days-of-week-${grade}-${seed}`,
    kind: "days-of-week",
    grade,
    competencyId: DAYS_OF_WEEK_COMPETENCY_ID,
    prompt: "Which comes first in the week?",
    options: [optionA, optionB],
    correctOptionId: correctIndex === i ? "a" : "b",
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal CalendarTimeBasicsQuestion. The
 * first RNG draw picks day-order vs. days-of-week (contract rule 5: one competency per generated
 * question); the rest pick which two items are compared. Throws if grade is not exactly 1 (this
 * competency group's only difficulty level, gradeCount: 1).
 */
export function generateCalendarTimeBasicsQuestion(
  grade: unknown,
  seed: number,
): CalendarTimeBasicsQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be exactly 1 or "P")`);
  }

  const rng = createRng(seed);
  const isDayOrder = rng() < 0.5;
  return isDayOrder
    ? generateDayOrder(grade, seed, rng)
    : generateDaysOfWeek(grade, seed, rng);
}
