import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, tagWrong, type Ask, type Level } from "./common.js";

/**
 * Make It Fair: two friends have plates of treats. The child may change only one plate, and adds or takes away treats
 * until both hold the same amount (or changes nothing when they already do). The answer is the final count on that plate.
 */
export const FAIR_FRIENDS = { bear: "🐻", rabbit: "🐰", fox: "🦊", frog: "🐸", mouse: "🐭" } as const;
export const FAIR_TREATS = { strawberry: "🍓", apple: "🍎", cookie: "🍪", pear: "🍐" } as const;

export type FairFriend = keyof typeof FAIR_FRIENDS;
export type FairTreat = keyof typeof FAIR_TREATS;

/** A plate is a grid of 5 columns by 3 rows; a cell is `row * 5 + column`. */
export const FAIR_CELLS = 15;

const CELLS = Array.from({ length: FAIR_CELLS }, (_, i) => i);
const ROWS = [0, 1, 2];

/** Every cell, in the order a plate fills up: a tight heap grows from the middle, a loose one jumps from side to side. */
function fillOrder(rng: Rng, columns: number[]): number[] {
  return columns.flatMap((col) => shuffle(rng, ROWS).map((row) => row * 5 + col));
}

function looseOrder(rng: Rng): number[] {
  const rows = ROWS.map(() => shuffle(rng, ROWS));
  // One cell from each column in turn, so even a few treats reach across the whole plate.
  return ROWS.flatMap((turn) => [0, 4, 2, 1, 3].map((col, k) => rows[k % 3]![turn]! * 5 + col));
}

export function makeFair(rng: Rng, { tier }: Level): Ask {
  const [mineFace, theirFace] = shuffle(rng, Object.keys(FAIR_FRIENDS) as FairFriend[]) as [FairFriend, FairFriend];
  const treat = pick(rng, Object.keys(FAIR_TREATS) as FairTreat[]);
  const [lo, hi] = byTier(tier, [1, 5], [3, 7], [5, 10]);
  // How the plate the child may change compares with the other one at the start.
  const start = pick(rng, ["more", "fewer", "same"] as const);
  const gap = start === "same" ? 0 : ri(rng, 1, tier === 2 ? 3 : 2);
  const small = ri(rng, lo!, hi! - gap);
  const target = start === "fewer" ? small + gap : small;
  const have = start === "more" ? small + gap : small;

  // Tier 3: one plate is heaped tight and the other spread wide, so the space they cover says nothing.
  const tightSide = tier >= 3 ? pick(rng, ["mine", "theirs"] as const) : undefined;
  const orderFor = (side: "mine" | "theirs"): number[] => {
    if (tier <= 1) return CELLS;
    if (tightSide === undefined) return shuffle(rng, CELLS);
    return tightSide === side ? fillOrder(rng, [2, 1, 3, 0, 4]) : looseOrder(rng);
  };
  const order = orderFor("mine");

  const options = Array.from({ length: FAIR_CELLS + 1 }, (_, n) => ({ id: String(n), label: String(n) }));
  const question: Ask = {
    game: "makefair",
    payload: {
      treat: FAIR_TREATS[treat],
      top: pick(rng, ["mine", "theirs"] as const),
      mine: { face: FAIR_FRIENDS[mineFace], start: have, order, tight: tightSide === "mine" },
      theirs: { face: FAIR_FRIENDS[theirFace], cells: orderFor("theirs").slice(0, target), tight: tightSide === "theirs" },
      words: {
        plateMine: `§makefair.plate.${mineFace}`,
        plateTheirs: `§makefair.plate.${theirFace}`,
        yours: "§makefair.yours",
        keeps: "§makefair.keeps",
        say: `§makefair.say.${treat}`,
        add: `§makefair.add.${treat}`,
        take: `§makefair.take.${treat}`,
        count: `§makefair.count.${treat}`,
        added: "§makefair.added",
        taken: "§makefair.taken",
        check: "§makefair.check",
      },
    },
    correctId: String(target),
    options,
    prompt: `makefair.${mineFace}`,
    vars: {},
    title: "ns.makefair",
  };
  return tagWrong(
    question,
    options.filter((o) => Number(o.id) !== target).map((o): [string, string] => [o.id, Number(o.id) > target ? "too-many" : "too-few"]),
  );
}
