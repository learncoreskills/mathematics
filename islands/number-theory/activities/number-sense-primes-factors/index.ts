import { defineActivity, randInt, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const IS_PRIME_MAX: Record<number, number> = { 1: 20, 2: 50, 5: 50 };
const IS_FACTOR_MAX_EXCLUSIVE: Record<number, number> = { 3: 50, 4: 100, 5: 100 };

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** One of n's real factors (not 1 or n), or any d in [2, n-1] when there is none. */
function pickFactor(rng: Rng, n: number): number {
  const factors: number[] = [];
  for (let d = 2; d < n; d++) if (n % d === 0) factors.push(d);
  return factors.length === 0 ? randInt(rng, 2, n - 1) : factors[randInt(rng, 0, factors.length - 1)]!;
}

/** A d in [2, n-1] that does not divide n (bounded retries, like the legacy plugin). */
function pickNonFactor(rng: Rng, n: number): number {
  let d = randInt(rng, 2, n - 1);
  for (let attempts = 0; n % d === 0 && attempts < 20; attempts++) d = randInt(rng, 2, n - 1);
  return d;
}

function isPrimeQuestion(tier: number, rng: Rng) {
  const n = randInt(rng, 2, IS_PRIME_MAX[tier] ?? 50);
  return { kind: "is-prime", n, correctId: isPrime(n) ? "yes" : "no" };
}

function isFactorQuestion(tier: number, rng: Rng) {
  const n = randInt(rng, 4, (IS_FACTOR_MAX_EXCLUSIVE[tier] ?? 100) - 1);
  const d = rng() < 0.5 ? pickFactor(rng, n) : pickNonFactor(rng, n);
  return { kind: "is-factor", n, d, correctId: n % d === 0 ? "yes" : "no" };
}

function commonMultipleQuestion(rng: Rng) {
  const a = randInt(rng, 2, 12);
  let b = randInt(rng, 2, 12);
  while (b === a) b = randInt(rng, 2, 12);
  return { kind: "common-multiple", a, b, correctValue: (a * b) / gcd(a, b) };
}

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    if (tier <= 2) return isPrimeQuestion(tier, rng);
    if (tier <= 4) return isFactorQuestion(tier, rng);
    const kind = randInt(rng, 0, 2);
    if (kind === 0) return isPrimeQuestion(tier, rng);
    return kind === 1 ? isFactorQuestion(tier, rng) : commonMultipleQuestion(rng);
  },
  check(question, answer) {
    return question.kind === "common-multiple" ? answer === question.correctValue : answer === question.correctId;
  },
  present(question, t) {
    if (question.kind === "common-multiple") {
      return { kind: "equation", prompt: `LCM(${String(question.a)}, ${String(question.b)})`, correctAnswer: question.correctValue as number };
    }
    const prompt = question.kind === "is-prime" ? t("isPrime", { n: question.n as number }) : t("isFactor", { d: question.d as number, n: question.n as number });
    // No optionIds: the legacy options (Yes / No) were never shuffled.
    return {
      prompt,
      options: [
        { id: "yes", label: t("yes") },
        { id: "no", label: t("no") },
      ],
    };
  },
});
