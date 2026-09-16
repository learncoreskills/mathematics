import { createRng, randInt } from "./rng.js";
import type { Grade, OddEvenQuestion, QuestionOption } from "./types.js";

type Parity = "odd" | "even";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

/** Per-grade maximum number for the "identify" question kind (data-model.md). */
const MAX_BY_GRADE: Record<Grade, number> = {
  1: 20,
  2: 100,
  3: 1_000,
  4: 10_000,
  5: 10_000,
};

/** The number's true parity. */
function parityOf(n: number): Parity {
  return n % 2 !== 0 ? "odd" : "even";
}

/** Deterministic random integer in [0, max] with the given parity, drawn from the given rng. */
function randomWithParity(rng: () => number, parity: Parity, max: number): number {
  const first = parity === "even" ? 0 : 1;
  const count = Math.floor((max - first) / 2) + 1;
  const k = randInt(rng, 0, count - 1);
  return first + 2 * k;
}

/**
 * "identify": pick a random N in [0, max] and ask whether it's odd or even. Used for grades 1-4,
 * and half the time at grade 5.
 */
function generateIdentify(grade: Grade, seed: number, rng: () => number): OddEvenQuestion {
  const max = MAX_BY_GRADE[grade];
  const n = randInt(rng, 0, max);
  const options: QuestionOption[] = [
    { id: "odd", label: "Odd" },
    { id: "even", label: "Even" },
  ];

  return {
    id: `number-sense-odd-even-${grade}-${seed}`,
    grade,
    kind: "identify",
    prompt: `Is ${n} odd or even?`,
    options,
    correctOptionId: parityOf(n),
  };
}

/**
 * "odd-one-out" (grade 5 only, the other half of the time): three numbers sharing one parity plus
 * one number of the opposite parity, shuffled into four options; the odd one out is the answer.
 */
function generateOddOneOut(grade: Grade, seed: number, rng: () => number): OddEvenQuestion {
  const parity: Parity = rng() < 0.5 ? "odd" : "even";
  const oppositeParity: Parity = parity === "odd" ? "even" : "odd";

  const matching: number[] = [];
  while (matching.length < 3) {
    const candidate = randomWithParity(rng, parity, 10_000);
    if (!matching.includes(candidate)) {
      matching.push(candidate);
    }
  }
  const oddOneOutValue = randomWithParity(rng, oppositeParity, 10_000);

  const values = [
    { value: matching[0]!, isOddOneOut: false },
    { value: matching[1]!, isOddOneOut: false },
    { value: matching[2]!, isOddOneOut: false },
    { value: oddOneOutValue, isOddOneOut: true },
  ];

  // Fisher-Yates shuffle, driven entirely by the given RNG.
  for (let i = values.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = values[i]!;
    values[i] = values[j]!;
    values[j] = temp;
  }

  const ids = ["a", "b", "c", "d"];
  let correctOptionId = "";
  const options: QuestionOption[] = values.map((entry, index) => {
    const id = ids[index]!;
    if (entry.isOddOneOut) {
      correctOptionId = id;
    }
    return { id, label: String(entry.value) };
  });

  return {
    id: `number-sense-odd-even-${grade}-${seed}`,
    grade,
    kind: "odd-one-out",
    prompt: "Which of these numbers is the odd one out?",
    options,
    correctOptionId,
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal OddEvenQuestion. Grades 1-4 always
 * produce "identify" questions; grade 5 produces "identify" ~50% of the time and "odd-one-out" the
 * other ~50%. Throws if grade is not an integer in 1..5.
 */
export function generateOddEvenQuestion(grade: number, seed: number): OddEvenQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const useOddOneOut = grade === 5 && rng() < 0.5;

  return useOddOneOut
    ? generateOddOneOut(grade, seed, rng)
    : generateIdentify(grade, seed, rng);
}
