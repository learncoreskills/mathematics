import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask, Level } from "./common.js";

// Name Tag Parade (name solid shapes): solids stand on a stage and the child gives each one a name tag.
// A tag can be used again and a name may not be needed, so no name is ever left over to be guessed.
// Tier 1: three plain upright solids. Tier 2: four everyday things. Tier 3: five, turned, stretched and squashed.

export type SolidName = "cube" | "sphere" | "cylinder" | "cone";
export const SOLID_NAMES: SolidName[] = ["cube", "sphere", "cylinder", "cone"];

export type Look = "plain" | "dice" | "block" | "ball" | "orange" | "can" | "drum" | "log" | "hat" | "wafer";

export interface Exhibit {
  id: string;
  solid: SolidName;
  look: Look;
  /** Width and height of the solid on a 100 by 100 board, before turning. */
  w: number;
  h: number;
  /** How far the drawing is turned, in degrees. */
  angle: number;
  /** Paint of a plain solid; never tied to its name. */
  colour: number;
}

export type TagVerdict = "right" | "cone_cylinder" | "cone_cube" | "cone_sphere" | "cube_cylinder" | "cube_sphere" | "cylinder_sphere";

const verdictOf = (truth: SolidName, said: SolidName): TagVerdict =>
  (truth === said ? "right" : truth < said ? `${truth}_${said}` : `${said}_${truth}`) as TagVerdict;

/** Right when every solid got its own name; else the pair of names mixed up first. */
export function judgeTags(things: Pick<Exhibit, "id" | "solid">[], said: Record<string, SolidName | undefined>): TagVerdict {
  for (const t of things) {
    const name = said[t.id];
    if (name !== t.solid) return verdictOf(t.solid, name!);
  }
  return "right";
}

type Form = Pick<Exhibit, "look" | "w" | "h" | "angle">;
const form = (look: Look, w: number, h: number, angle = 0): Form => ({ look, w, h, angle });

const PLAIN: Record<SolidName, Form> = {
  cube: form("plain", 66, 66),
  sphere: form("plain", 76, 76),
  cylinder: form("plain", 46, 64),
  cone: form("plain", 54, 66),
};

const THINGS: Record<SolidName, Form[]> = {
  cube: [form("dice", 66, 66), form("block", 66, 66)],
  sphere: [form("ball", 76, 76), form("orange", 68, 68)],
  cylinder: [form("can", 46, 62), form("drum", 64, 38), form("log", 38, 70, 90)],
  cone: [form("hat", 50, 66), form("wafer", 44, 68, 180)],
};

/** Tier 3: the same solids in views a child meets less often. */
const HARD: Record<SolidName, Form[]> = {
  cube: [form("plain", 66, 66, 25), form("dice", 66, 66, 40), form("block", 66, 66, 330)],
  sphere: [form("plain", 56, 56), form("ball", 76, 76, 40), form("orange", 50, 50)],
  cylinder: [form("plain", 70, 28), form("plain", 28, 72, 60), form("drum", 64, 34, 180), form("log", 36, 72, 120), form("can", 46, 62, 90)],
  cone: [form("plain", 68, 40, 180), form("plain", 40, 72, 90), form("hat", 50, 66, 135), form("wafer", 44, 68, 225), form("plain", 54, 66, 300)],
};

export const PARADE_TIERS: Record<number, { count: number; kinds: number; forms: (s: SolidName) => Form[] }> = {
  1: { count: 3, kinds: 2, forms: (s) => [PLAIN[s], PLAIN[s]] },
  2: { count: 4, kinds: 3, forms: (s) => THINGS[s] },
  3: { count: 5, kinds: 3, forms: (s) => HARD[s] },
};

/** `count` names, none more than twice, with at least `kinds` different ones. */
function lineUp(rng: Rng, count: number, kinds: number): SolidName[] {
  for (;;) {
    const names = shuffle(rng, [...SOLID_NAMES, ...SOLID_NAMES]).slice(0, count);
    if (new Set(names).size >= kinds) return names;
  }
}

const WORDS = ["lang", "solid", "empty", "picked", "placed", "first", "done", "miss", "stage", "tags"];

export function nameTags(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const cfg = PARADE_TIERS[tier]!;
  const names = lineUp(rng, cfg.count, cfg.kinds);
  const stock = Object.fromEntries(SOLID_NAMES.map((s) => [s, shuffle(rng, cfg.forms(s))])) as Record<SolidName, Form[]>;
  const used: Record<SolidName, number> = { cube: 0, sphere: 0, cylinder: 0, cone: 0 };
  const paints = shuffle(rng, [0, 1, 2, 3, 4]);
  const things: Exhibit[] = names.map((solid, i) => ({ id: `t${i + 1}`, solid, ...stock[solid][used[solid]++]!, colour: paints[i]! }));

  // Every mix-up this parade allows.
  const slips = [...new Set(things.flatMap((t) => SOLID_NAMES.filter((s) => s !== t.solid).map((s) => verdictOf(t.solid, s))))];

  return {
    game: "nametags",
    payload: {
      things,
      tags: shuffle(rng, SOLID_NAMES),
      names: Object.fromEntries(SOLID_NAMES.map((s) => [s, `§ge.sol.${s}`])),
      words: Object.fromEntries(WORDS.map((k) => [k, `§nt.${k}`])),
    },
    correctId: "right",
    options: (["right", ...slips] as TagVerdict[]).map((v) => ({ id: v, label: `§nt.v.${v}` })),
    prompt: tier === 1 ? "nametags.solids" : "nametags.things",
    vars: {},
    title: "geo.nametags",
    misconception: Object.fromEntries(slips.map((v) => [v, v])),
  };
}
