import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Ducks Come Ashore (K join stories within 10): the child acts out an "add to" or "put together" story by bringing
// exactly the animals the story names from a sea that holds more, then taps how many are on the beach.
// Tier 1: totals 4-5, only the story's animals swim. Tier 2: totals 6-8, another animal swims too. Tier 3: totals
// 7-10, everyone on the sand goes under a big umbrella, so the child counts on instead of counting what is shown.
// Answer: `<what was brought>-<total tapped>`, where the first part is ok, few, many, mix or other.

export type AshoreKind = "duck" | "turtle" | "crab";

export const ASHORE_EMOJI: Record<AshoreKind, string> = { duck: "🦆", turtle: "🐢", crab: "🦀" };
export const ASHORE_STATES = ["ok", "few", "many", "mix", "other"] as const;
export type AshoreState = (typeof ASHORE_STATES)[number];
export const ASHORE_MAX = 10;

/** What the child brought, compared with what the story brings. */
export function ashoreState(need: Partial<Record<AshoreKind, number>>, brought: readonly AshoreKind[]): AshoreState {
  const count = (k: AshoreKind): number => brought.filter((b) => b === k).length;
  if (brought.some((k) => need[k] === undefined)) return "other";
  const diffs = (Object.keys(need) as AshoreKind[]).map((k) => count(k) - need[k]!);
  if (diffs.every((d) => d === 0)) return "ok";
  if (diffs.every((d) => d <= 0)) return "few";
  return diffs.every((d) => d >= 0) ? "many" : "mix";
}

export function ashore(rng: Rng, l: Level): Ask {
  // One draw sets both the story and the total, independently of each other. It also makes the first two seeds,
  // which the samples show, tell different stories with different totals.
  const k = ri(rng, 0, 99);
  const joinTwo = k % 2 === 1;
  const lo = byTier(l.tier, 4, 6, 7);
  const total = lo + (Math.floor(k / 2) % (byTier(l.tier, 5, 8, 10) - lo + 1));
  // The first group: 1-5 ducks already there, or 2 and up of each kind when both arrive. At least 2 always come
  // second. 60 splits evenly over every span, and adding the tier keeps one seed from always starting the same.
  const j = ri(rng, 0, 59) + l.tier;
  const a = joinTwo ? 2 + (j % (total - 3)) : 1 + (j % Math.min(5, total - 2));
  const b = total - a;
  const hidden = l.tier >= 3;
  const [second, third] = shuffle(rng, ["turtle", "crab"] as const) as [AshoreKind, AshoreKind];
  const need: Partial<Record<AshoreKind, number>> = joinTwo ? { duck: a, [second]: b } : { duck: b };
  // The sea always holds more than the story brings, by a varying amount, and counting it (one kind or all of it)
  // never gives the total.
  const others = l.tier >= 2 ? ri(rng, 1, 3) : 0;
  const swimmers: AshoreKind[] = (Object.keys(need) as AshoreKind[]).flatMap((k) => {
    const n = need[k]!;
    const extra = pick(rng, [1, 2, 3, 4, 5].filter((e) => n + e !== total && (joinTwo || n + e + others !== total)));
    return Array<AshoreKind>(n + extra).fill(k);
  });
  swimmers.push(...Array<AshoreKind>(others).fill(joinTwo ? third : second));
  const animals = Object.fromEntries(
    (["duck", "turtle", "crab"] as const).map((k) => [k, { emoji: ASHORE_EMOJI[k], name: `§ac.${k}` }]),
  );

  const correctId = `ok-${total}`;
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const state of ASHORE_STATES) {
    for (let n = 1; n <= ASHORE_MAX; n++) {
      const id = `${state}-${n}`;
      options.push({ id, label: `§ac.state.${state} ${n}` });
      if (id === correctId) continue;
      misconception[id] =
        state !== "ok" ? state : n === a || n === b ? "one-group" : Math.abs(n - total) === 1 ? "miscount" : "total";
    }
  }

  return {
    game: "ashore",
    payload: {
      start: joinTwo ? 0 : a,
      need,
      sea: shuffle(rng, swimmers),
      animals,
      hidden,
      max: ASHORE_MAX,
      words: {
        sea: "§ac.sea",
        sand: "§ac.sand",
        umbrella: "§ac.umbrella",
        how: `§ac.how${joinTwo ? "" : "Add"}${hidden ? "Hide" : ""}`,
        count: `§ac.count${hidden ? "Hide" : ""}`,
        hear: "§ac.hear",
        lang: "§lang",
      },
    },
    correctId,
    options,
    prompt: `${joinTwo ? "ashorePut" : a === 1 ? "ashoreAddOne" : "ashoreAdd"}${hidden ? "Hide" : ""}`,
    vars: joinTwo ? { a, b, $others: `ac.many.${second}`, e: ASHORE_EMOJI[second] } : { a, b },
    title: "op.ashore",
    misconception,
  };
}
