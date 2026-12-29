import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";
import { PARADE_TIERS, SOLID_NAMES, type Exhibit, type SolidName } from "./nametags.js";

// Solid Fishing Pond (name solid shapes): solids float past and a fisher asks for them one by one, by name. The child
// goes from the word to the solid; no picture of the wanted one is ever shown.
// Tier 1: three calls, plain solids. Tier 2: four calls, everyday things. Tier 3: five calls, turned and squashed.
// All four names are always afloat, and at least three solids stay behind, so no call is answered by what is left.

export const POND_TIERS: Record<number, { calls: number; afloat: number }> = {
  1: { calls: 3, afloat: 6 },
  2: { calls: 4, afloat: 7 },
  3: { calls: 5, afloat: 8 },
};

/** `right`, or `mix_<a>_<b>` for the two solid names the child confused. */
export function judgeCatch(asked: SolidName, caught: SolidName): string {
  return asked === caught ? "right" : `mix_${[asked, caught].sort().join("_")}`;
}

const WORDS = [
  "lang", "pond", "bucket", "solid", "hear", "of", "caught", "miss",
  "dice", "block", "ball", "orange", "can", "drum", "log", "hat", "wafer",
  "plain_cube", "plain_sphere", "plain_cylinder", "plain_cone",
  "call_cube", "call_sphere", "call_cylinder", "call_cone",
];

export function solidPond(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const cfg = POND_TIERS[tier]!;

  // Two of each name, cut down to the pond size with every name still there; then the calls, three names or more.
  let names: SolidName[];
  do names = shuffle(rng, [...SOLID_NAMES, ...SOLID_NAMES]).slice(0, cfg.afloat);
  while (new Set(names).size < SOLID_NAMES.length);
  let calls: SolidName[];
  do calls = shuffle(rng, names).slice(0, cfg.calls);
  while (new Set(calls).size < 3);

  const stock = Object.fromEntries(SOLID_NAMES.map((s) => [s, shuffle(rng, PARADE_TIERS[tier]!.forms(s))]));
  const used: Record<SolidName, number> = { cube: 0, sphere: 0, cylinder: 0, cone: 0 };
  const solids: Exhibit[] = names.map((solid, i) => ({ id: `s${i + 1}`, solid, ...stock[solid]![used[solid]++]!, colour: ri(rng, 0, 4) }));

  // Every mix-up these calls allow.
  const slips = [...new Set(calls.flatMap((a) => SOLID_NAMES.filter((s) => s !== a).map((s) => judgeCatch(a, s))))];

  return {
    game: "solidpond",
    payload: {
      solids,
      calls,
      words: Object.fromEntries(WORDS.map((k) => [k, `§sp.${k}`])),
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§sp.v.${id}` })),
    prompt: "solidpond",
    vars: {},
    title: "geo.solidpond",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
