import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask, Level } from "./common.js";
import { PARADE_TIERS, SOLID_NAMES, type Exhibit, type SolidName } from "./nametags.js";

// Solid Flip Pairs (name solid shapes): picture cards and name cards lie face down. The child turns one of each and
// judges whether that name belongs to that picture, so every turn is a naming decision and luck cannot win.
// Tier 1: three plain solids. Tier 2: three everyday things. Tier 3: all four, turned, stretched and squashed.

export const FLIP_PAIRS: Record<number, number> = { 1: 3, 2: 3, 3: 4 };

/** `right`, `miss_<solid>` (a true pair called different) or `mix_<a>_<b>` (two solids called the same). */
export function judgeFlip(picture: SolidName, name: SolidName, saidYes: boolean): string {
  if ((picture === name) === saidYes) return "right";
  if (!saidYes) return `miss_${picture}`;
  return `mix_${[picture, name].sort().join("_")}`;
}

const WORDS = [
  "lang", "pictures", "names", "picture", "name", "yes", "no", "ask", "first", "needName", "needPicture", "judge",
  "pair", "different", "found", "miss", "dice", "block", "ball", "orange", "can", "drum", "log", "hat", "wafer",
  "plain_cube", "plain_sphere", "plain_cylinder", "plain_cone",
];

export function solidFlip(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const solids = shuffle(rng, SOLID_NAMES).slice(0, FLIP_PAIRS[tier]!);
  const paints = shuffle(rng, [0, 1, 2, 3, 4]);
  const pics: Exhibit[] = solids.map((solid, i) => ({
    id: `p${i + 1}`,
    solid,
    ...shuffle(rng, PARADE_TIERS[tier]!.forms(solid))[0]!,
    colour: paints[i]!,
  }));

  // Every slip these cards allow.
  const slips = solids.flatMap((a) => [judgeFlip(a, a, false), ...solids.filter((b) => a < b).map((b) => judgeFlip(a, b, true))]);

  return {
    game: "solidflip",
    payload: {
      pics,
      deck: shuffle(rng, solids),
      labels: Object.fromEntries(SOLID_NAMES.map((s) => [s, `§ge.sol.${s}`])),
      words: Object.fromEntries(WORDS.map((k) => [k, `§sf.${k}`])),
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§sf.v.${id}` })),
    prompt: "solidflip",
    vars: {},
    title: "geo.solidflip",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
