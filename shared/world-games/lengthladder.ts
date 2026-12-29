import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Ladder of Lengths (order three lengths directly, Metrovia G1): three harbour things lie anywhere on the pier. The
// child puts each on a rung of a ladder beside a wall, so their left ends start together, and orders them by length.
// Tier 1: longest on top, big differences, a thing put on a rung slides to the wall by itself. Tier 2: longest or
// shortest on top, smaller differences, the child pushes each thing to the wall. Tier 3: two things differ by one step.

/** The width of the pier and of a rung, in steps. */
export const LADDER_TRACK = 20;

/** Thinnest to thickest, so the look of a thing never tells its length. */
export const LADDER_THINGS = ["ribbon", "rope", "oar", "pipe", "plank", "fish"] as const;
export type LadderThingKey = (typeof LADDER_THINGS)[number];

export interface LadderThing {
  id: LadderThingKey;
  name: string;
  /** Length in steps. */
  len: number;
  /** Steps from the left edge of the pier to the thing's left end while it lies loose. */
  at: number;
}

function lengths(rng: Rng, tier: number): number[] {
  if (tier === 1) {
    const a = ri(rng, 3, 5);
    const b = a + ri(rng, 3, 4);
    return [a, b, b + ri(rng, 3, 4)];
  }
  if (tier === 2) {
    const a = ri(rng, 5, 8);
    const b = a + ri(rng, 2, 3);
    return [a, b, b + ri(rng, 2, 3)];
  }
  const a = ri(rng, 8, 11);
  const first = pick(rng, [1, 2]);
  const second = first === 2 ? 1 : pick(rng, [1, 2]);
  return [a, a + first, a + first + second];
}

/** Loose places, never against the wall; above tier 1 the right ends do not stand in the order of the lengths. */
function places(rng: Rng, tier: number, lens: number[]): number[] {
  const roll = (): number[] => lens.map((len) => ri(rng, 1, LADDER_TRACK - len));
  const honest = (at: number[]): boolean => at[0]! + lens[0]! < at[1]! + lens[1]! && at[1]! + lens[1]! < at[2]! + lens[2]!;
  let at = roll();
  for (let tries = 0; tries < 30 && tier > 1 && honest(at); tries++) at = roll();
  return at;
}

export function lengthLadder(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const top: "long" | "short" = tier === 1 ? "long" : pick(rng, ["long", "short"] as const);
  const lens = lengths(rng, tier); // shortest first
  const at = places(rng, tier, lens);
  // Indices into LADDER_THINGS are thickness ranks. Above tier 1 thickness must not rise with length.
  let looks = shuffle(rng, LADDER_THINGS.map((_, i) => i)).slice(0, 3);
  while (tier > 1 && looks[0]! < looks[1]! && looks[1]! < looks[2]!) looks = shuffle(rng, looks);
  const bySize: LadderThing[] = looks.map((look, i) => ({ id: LADDER_THINGS[look]!, name: `§ladder.${LADDER_THINGS[look]!}`, len: lens[i]!, at: at[i]! }));

  const down = (order: LadderThing[]): string => order.map((t) => t.id).join(",");
  const right = top === "long" ? [...bySize].reverse() : bySize;
  const correctId = down(right);
  const [a, b, c] = right as [LadderThing, LadderThing, LadderThing];
  const thick = [...bySize].sort((x, y) => LADDER_THINGS.indexOf(y.id) - LADDER_THINGS.indexOf(x.id));
  const byThickness = down(top === "long" ? thick : [...thick].reverse());
  const wrong: [LadderThing[], string][] = [
    [[c, b, a], "flipped"],
    [[b, a, c], "top-two"],
    [[a, c, b], "bottom-two"],
    [[b, c, a], "first-last"],
    [[c, a, b], "first-last"],
  ];
  const misconception: Record<string, string> = {};
  // An upside-down ladder is named as such even when it also follows thickness.
  for (const [order, tag] of wrong) misconception[down(order)] = down(order) === byThickness && tag !== "flipped" ? "thickness" : tag;
  const ids = shuffle(rng, [correctId, ...wrong.map(([order]) => down(order))]);
  const label = (id: string): string => id.split(",").map((k) => `§ladder.${k}`).join(", ");

  return {
    game: "lengthladder",
    payload: {
      things: shuffle(rng, bySize),
      track: LADDER_TRACK,
      top,
      snap: tier === 1,
      words: {
        pier: "§ladder.pier",
        ladder: "§ladder.ladder",
        rung: "§ladder.rung",
        top: `§ladder.top.${top}`,
        push: "§ladder.push",
        wall: "§ladder.wall",
        loose: "§ladder.loose",
        empty: "§ladder.empty",
      },
    },
    correctId,
    options: ids.map((id) => ({ id, label: label(id) })),
    prompt: `ladder.${top}`,
    vars: {},
    title: "mea.lengthladder",
    misconception,
  };
}
