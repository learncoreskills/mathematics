import { defineActivity, randInt, type ActivityQuestion, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];
type Parts = { equation: string; correctValue: number };

function formatTenths(tenths: number): string {
  return `${Math.floor(tenths / 10)}.${tenths % 10}`;
}

function times(rng: Rng, factor: number): Parts {
  const n = randInt(rng, 1, 999);
  return { equation: `${n} × ${factor}`, correctValue: n * factor };
}

function dividedBy(rng: Rng, divisor: number): Parts {
  const m = randInt(rng, 1, 999);
  return { equation: `${m * divisor} ÷ ${divisor}`, correctValue: m };
}

function tier4(rng: Rng): Parts {
  const divisor = rng() < 0.5 ? 10 : 100;
  return dividedBy(rng, divisor);
}

const TIER5_KINDS: ((rng: Rng) => Parts)[] = [
  (rng) => dividedBy(rng, 1000),
  (rng) => {
    const tenths = randInt(rng, 1, 999);
    return { equation: `${formatTenths(tenths)} × 10`, correctValue: tenths };
  },
  (rng) => {
    const tenths = randInt(rng, 1, 999);
    return { equation: `${formatTenths(tenths)} × 100`, correctValue: tenths * 10 };
  },
  (rng) => dividedBy(rng, 10),
];

function tier5(rng: Rng): Parts {
  return TIER5_KINDS[randInt(rng, 0, TIER5_KINDS.length - 1)]!(rng);
}

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng: Rng) {
    switch (tier) {
      case 1: return times(rng, 10);
      case 2: return times(rng, 100);
      case 3: return times(rng, 1000);
      case 4: return tier4(rng);
      default: return tier5(rng);
    }
  },
  present(question: ActivityQuestion) {
    return { prompt: question.equation as string };
  },
});
