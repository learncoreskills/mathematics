import { createRng, randInt } from "./rng.js";
import type { PrimesFactorsQuestion, Grade } from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

/** Trial division up to sqrt(n). n < 2 is never prime. Pure. */
export function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) return false;
  }
  return true;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function lcm(a: number, b: number): number {
  return (a * b) / gcd(a, b);
}

/** N range per grade for "is-prime" (data-model.md). Grade 5 reuses grade 2's wider range. */
const IS_PRIME_MAX_BY_GRADE: Partial<Record<Grade, number>> = { 1: 20, 2: 50, 5: 50 };

/**
 * Exclusive upper bound of the N range per grade for "is-factor" (data-model.md — "[4, 50)" and
 * "[4, 100)"). Grade 5 reuses grade 4's wider range.
 */
const IS_FACTOR_MAX_EXCLUSIVE_BY_GRADE: Partial<Record<Grade, number>> = { 3: 50, 4: 100, 5: 100 };

/**
 * Picks D as one of N's real factors (excluding 1 and N itself), chosen uniformly among them.
 * Falls back to a random D in [2, N-1] when N has no such factor (e.g. N is prime) — the fallback
 * then correctly yields a "no" answer since it won't divide N evenly.
 */
function pickFactorD(rng: () => number, n: number): number {
  const factors: number[] = [];
  for (let d = 2; d < n; d++) {
    if (n % d === 0) factors.push(d);
  }
  if (factors.length === 0) {
    return randInt(rng, 2, n - 1);
  }
  return factors[randInt(rng, 0, factors.length - 1)]!;
}

/**
 * Picks D as a random integer in [2, N-1] that does NOT evenly divide N, resampling to guarantee
 * the intended "no" case. Bounded retries: if every value happens to divide N (shouldn't happen
 * for N >= 4, but guarded defensively), whatever D was last drawn is returned — the caller always
 * derives the labeled answer from the real N % D, so this can never mislabel a question.
 */
function pickNonFactorD(rng: () => number, n: number): number {
  let d = randInt(rng, 2, n - 1);
  let attempts = 0;
  while (n % d === 0 && attempts < 20) {
    d = randInt(rng, 2, n - 1);
    attempts++;
  }
  return d;
}

function generateIsPrime(grade: Grade, seed: number, rng: () => number): PrimesFactorsQuestion {
  const max = IS_PRIME_MAX_BY_GRADE[grade] ?? 50;
  const n = randInt(rng, 2, max);
  return {
    id: `number-sense-primes-factors-${grade}-${seed}`,
    grade,
    kind: "is-prime",
    prompt: `Is ${n} a prime number?`,
    options: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
    correctOptionId: isPrime(n) ? "yes" : "no",
    n,
  };
}

function generateIsFactor(grade: Grade, seed: number, rng: () => number): PrimesFactorsQuestion {
  const maxExclusive = IS_FACTOR_MAX_EXCLUSIVE_BY_GRADE[grade] ?? 100;
  const n = randInt(rng, 4, maxExclusive - 1);
  const d = rng() < 0.5 ? pickFactorD(rng, n) : pickNonFactorD(rng, n);
  return {
    id: `number-sense-primes-factors-${grade}-${seed}`,
    grade,
    kind: "is-factor",
    prompt: `Is ${d} a factor of ${n}?`,
    options: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
    // Always derived from the real divisibility, never assumed from which branch drew D.
    correctOptionId: n % d === 0 ? "yes" : "no",
  };
}

function generateCommonMultiple(grade: Grade, seed: number, rng: () => number): PrimesFactorsQuestion {
  const a = randInt(rng, 2, 12);
  let b = randInt(rng, 2, 12);
  while (b === a) {
    b = randInt(rng, 2, 12);
  }
  return {
    id: `number-sense-primes-factors-${grade}-${seed}`,
    grade,
    kind: "common-multiple",
    prompt: `What is the smallest common multiple of ${a} and ${b}?`,
    numericAnswer: lcm(a, b),
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal PrimesFactorsQuestion. Grades 1-2
 * always generate "is-prime"; grades 3-4 always generate "is-factor"; grade 5 picks uniformly
 * among all three kinds via the first RNG draw. Throws if grade is not an integer in 1..5
 * (gradeCount: 5).
 */
export function generatePrimesFactorsQuestion(grade: number, seed: number): PrimesFactorsQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);

  if (grade === 1 || grade === 2) {
    return generateIsPrime(grade, seed, rng);
  }
  if (grade === 3 || grade === 4) {
    return generateIsFactor(grade, seed, rng);
  }

  const kindIndex = randInt(rng, 0, 2);
  switch (kindIndex) {
    case 0:
      return generateIsPrime(grade, seed, rng);
    case 1:
      return generateIsFactor(grade, seed, rng);
    default:
      return generateCommonMultiple(grade, seed, rng);
  }
}
