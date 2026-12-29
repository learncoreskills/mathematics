import { defineActivity, randInt, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

type Parity = "odd" | "even";

const MAX_BY_TIER = [20, 100, 1_000, 10_000, 10_000];
const IDS = ["a", "b", "c", "d"];

function parityOf(n: number): Parity {
  return n % 2 !== 0 ? "odd" : "even";
}

/** A number of the given parity in [0, max], drawn uniformly. */
function randomWithParity(rng: Rng, parity: Parity, max: number): number {
  const first = parity === "even" ? 0 : 1;
  const count = Math.floor((max - first) / 2) + 1;
  return first + 2 * randInt(rng, 0, count - 1);
}

function identify(tier: number, rng: Rng) {
  const n = randInt(rng, 0, MAX_BY_TIER[tier - 1]!);
  return { kind: "identify", n, correctId: parityOf(n) };
}

function oddOneOut(rng: Rng) {
  const parity: Parity = rng() < 0.5 ? "odd" : "even";
  const opposite: Parity = parity === "odd" ? "even" : "odd";
  const matching: number[] = [];
  while (matching.length < 3) {
    const candidate = randomWithParity(rng, parity, 10_000);
    if (!matching.includes(candidate)) matching.push(candidate);
  }
  const outlier = randomWithParity(rng, opposite, 10_000);
  const values = [
    { value: matching[0]!, out: false },
    { value: matching[1]!, out: false },
    { value: matching[2]!, out: false },
    { value: outlier, out: true },
  ];
  for (let i = values.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = values[i]!;
    values[i] = values[j]!;
    values[j] = temp;
  }
  return {
    kind: "odd-one-out",
    values: values.map((v) => v.value),
    correctId: IDS[values.findIndex((v) => v.out)]!,
  };
}

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    // Options keep their legacy fixed order (no base shuffle), so optionIds is not set.
    const useOddOneOut = tier === 5 && rng() < 0.5;
    return useOddOneOut ? oddOneOut(rng) : identify(tier, rng);
  },
  present(question, t) {
    if (question.kind === "odd-one-out") {
      return {
        prompt: t("oddOneOut"),
        options: (question.values as number[]).map((v, i) => ({ id: IDS[i]!, label: String(v) })),
      };
    }
    return {
      prompt: t("identify", { n: question.n as number }),
      options: [
        { id: "odd", label: t("odd") },
        { id: "even", label: t("even") },
      ],
    };
  },
});
