import { defineActivity, randInt } from "@learncoreskills/activity-kit";
import type { GenericScene as Scene } from "@learncoreskills/plugin-engine";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

/** One authored variant: the frog starts on `start` and hops `hop` times. `level` 1 is tier 1; levels 2 and 3 are tier 2. */
interface Variant {
  level: 1 | 2 | 3;
  start: number;
  hop: number;
}

const HOP_KEYS = {
  startCounted: "count-on-hop-chart.startCounted",
  tooFar: "count-on-hop-chart.tooFar",
  hopsOnly: "count-on-hop-chart.hopsOnly",
  stayed: "count-on-hop-chart.stayed",
};

const run = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, k) => from + k);

/**
 * L1 start 1-20, hop 1-3, numbered pads - L2 start to 60, hop 4-6, pads unnumbered after the start -
 * L3 start to 120, a hop that crosses a ten (98 + 4). Order matters: it decides which variant a seed picks.
 */
function buildVariants(): Variant[] {
  const out: Variant[] = [];
  for (const start of [2, 5, 8, 11, 14, 17, 19]) for (const hop of [1, 2, 3]) out.push({ level: 1, start, hop });
  for (const start of [23, 27, 34, 38, 45, 49, 52, 56]) for (const hop of [4, 5, 6]) out.push({ level: 2, start, hop });
  for (const start of [96, 97, 98, 99, 106, 107, 108, 109, 116, 117]) {
    for (const hop of [3, 4, 5]) if ((start % 10) + hop >= 10 && start + hop <= 120) out.push({ level: 3, start, hop });
  }
  return out;
}

const VARIANTS = buildVariants();
const tierOf = (v: Variant): number => (v.level === 1 ? 1 : 2);

/** The right landing first, then up to three distinct wrong ones, each with the hint it earns. */
function answers(v: Variant): { values: number[]; hints: (string | null)[] } {
  const land = v.start + v.hop;
  const wrongs: [number, string][] = [
    [land - 1, HOP_KEYS.startCounted],
    [land + 1, HOP_KEYS.tooFar],
    [v.hop, HOP_KEYS.hopsOnly],
    [v.start, HOP_KEYS.stayed],
  ];
  const picked: [number, string][] = [];
  for (const w of wrongs) if (w[0] !== land && w[0] >= 0 && !picked.some((p) => p[0] === w[0])) picked.push(w);
  for (let d = 1; picked.length < 3; d++) {
    for (const value of [land + d, land - d]) {
      if (picked.length < 3 && value >= 0 && !picked.some((p) => p[0] === value)) picked.push([value, HOP_KEYS.stayed]);
    }
  }
  const kept = picked.slice(0, 3);
  return { values: [land, ...kept.map((p) => p[0])], hints: [null, ...kept.map((p) => p[1])] };
}

const IDS = ["a", "b", "c", "d"];

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    const pool = VARIANTS.filter((v) => tierOf(v) === tier);
    const v = pool[randInt(rng, 0, pool.length - 1)]!;
    const { values, hints } = answers(v);
    const scene: Scene = {
      type: "count-path",
      emoji: "🪷",
      paths: [{ optionId: "tap", numbers: run(v.start, v.start + v.hop - 1) }],
      tap: { tags: v.level === 1 ? "numbers" : "none", highlightLast: true, target: v.hop - 1 },
    };
    const feedback: Record<string, string> = {};
    hints.forEach((key, i) => {
      if (key) feedback[IDS[i]!] = key;
    });
    return {
      start: v.start,
      hop: v.hop,
      optionValues: values,
      optionIds: IDS.slice(0, values.length),
      correctId: "a",
      scene,
      feedback,
    };
  },
  present(question, t) {
    const hop = question.hop as number;
    const values = question.optionValues as number[];
    return {
      prompt: t(hop === 1 ? "prompt.one" : "prompt.many", { start: question.start as number, hop }),
      options: question.optionIds!.map((id) => ({ id, label: String(values[IDS.indexOf(id)]) })),
      scene: question.scene!,
    };
  },
});
