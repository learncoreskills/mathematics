import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Parade Blocks (build a 1:1 block graph, G1): wagons of creatures roll past one at a time and are then gone, so the
// graph is the child's only record. One block for each creature, in the column of its colour.
// Tier 1: 2 colours, one creature per wagon. Tier 2: 3 colours, some wagons carry two (one block per creature, not per
// wagon). Tier 3: 3 colours, wagons of up to three, and green visitors who get no block.

export type BlockColour = "red" | "blue" | "yellow";
export type CreatureColour = BlockColour | "green";
export interface Creature {
  colour: CreatureColour;
  body: 0 | 1 | 2;
}

export const BLOCK_MARKS: Record<CreatureColour, string> = { red: "●", blue: "▲", yellow: "■", green: "✚" };
const COLOURS: BlockColour[] = ["red", "blue", "yellow"];

/** The answer: how many blocks each column holds, in the order the columns are drawn, such as `blue3-red5`. */
export const blockGraphId = (cols: readonly BlockColour[], counts: Record<BlockColour, number>): string =>
  cols.map((c) => `${c}${String(counts[c])}`).join("-");

/** Every count list for `n` columns, each in `lo`..5, whose total is in `min`..`max` (no two equal for two columns). */
function countLists(n: number, lo: number, min: number, max: number): number[][] {
  const all = (k: number): number[][] =>
    k === 0 ? [[]] : all(k - 1).flatMap((head) => Array.from({ length: 6 - lo }, (_, i) => [...head, lo + i]));
  return all(n).filter((list) => {
    const total = list.reduce((a, b) => a + b, 0);
    return total >= min && total <= max && (n > 2 || list[0] !== list[1]);
  });
}

/** Cuts the creatures into wagons of 1 to `most`. */
function chunk(rng: Rng, creatures: CreatureColour[], most: number): CreatureColour[][] {
  const out: CreatureColour[][] = [];
  for (let i = 0; i < creatures.length; ) {
    const size = ri(rng, 1, most);
    out.push(creatures.slice(i, i + size));
    i += size;
  }
  return out;
}

/** Takes one creature of the colour out of the pile. */
function take(pile: CreatureColour[], colour: CreatureColour): CreatureColour {
  pile.splice(pile.indexOf(colour), 1);
  return colour;
}

export function blockParade(rng: Rng, l: Level): Ask {
  const cols = shuffle(rng, COLOURS).slice(0, byTier(l.tier, 2, 3, 3));
  const list = pick(rng, byTier(l.tier, countLists(2, 1, 5, 8), countLists(3, 1, 8, 10), countLists(3, 2, 9, 12)));
  const counts: Record<BlockColour, number> = { red: 0, blue: 0, yellow: 0 };
  cols.forEach((c, i) => (counts[c] = list[i]!));

  const pile: CreatureColour[] = shuffle(rng, cols.flatMap((c) => Array<CreatureColour>(counts[c]).fill(c)));
  if (l.tier >= 3) pile.splice(0, pile.length, ...shuffle(rng, [...pile, ...Array<CreatureColour>(ri(rng, 1, 2)).fill("green")]));

  const groups: CreatureColour[][] = [];
  if (l.tier === 2) {
    // Always one pair of the same colour and one pair of two colours.
    const same = pick(rng, cols.filter((c) => counts[c] >= 2));
    groups.push([take(pile, same), take(pile, same)]);
    const first = take(pile, pile[0]!);
    groups.push([first, take(pile, pile.find((c) => c !== first)!)]);
  } else if (l.tier >= 3) {
    // Always one full wagon of three.
    groups.push(pile.splice(0, 3));
  }
  groups.push(...chunk(rng, pile, byTier(l.tier, 1, 2, 3)));
  const wagons: Creature[][] = shuffle(rng, groups).map((group) =>
    shuffle(rng, group).map((colour) => ({ colour, body: ri(rng, 0, 2) as 0 | 1 | 2 })),
  );

  const correctId = blockGraphId(cols, counts);
  const label = (n: Record<BlockColour, number>): string => cols.map((c) => `${BLOCK_MARKS[c]}${String(n[c])}`).join(" ");
  const options = [{ id: correctId, label: label(counts) }];
  const misconception: Record<string, string> = {};
  const wrong = (n: Record<BlockColour, number>, tag: string): void => {
    const id = blockGraphId(cols, n);
    if (id === correctId || misconception[id] !== undefined || cols.some((c) => n[c] < 0)) return;
    options.push({ id, label: label(n) });
    misconception[id] = tag;
  };
  // One block for each wagon that held the colour, not one for each creature.
  const perWagon = { ...counts };
  for (const c of cols) perWagon[c] = wagons.filter((w) => w.some((x) => x.colour === c)).length;
  wrong(perWagon, "wagon");
  for (const c of cols) {
    wrong({ ...counts, [c]: counts[c] - 1 }, "missed");
    wrong({ ...counts, [c]: counts[c] + 1 }, "extra");
    for (const d of cols) if (d !== c) wrong({ ...counts, [c]: counts[c] - 1, [d]: counts[d] + 1 }, "column");
  }

  return {
    game: "blockparade",
    payload: {
      cols: cols.map((id) => ({ id, mark: BLOCK_MARKS[id], name: `§bp.column.${id}`, add: `§bp.add.${id}` })),
      wagons,
      names: {
        red: "§bp.red",
        blue: "§bp.blue",
        yellow: "§bp.yellow",
        green: "§bp.green",
      },
      words: { wagon: "§bp.wagon", next: "§bp.next", last: "§bp.last", restart: "§bp.restart" },
    },
    correctId,
    options,
    prompt: byTier(l.tier, "bpOne", "bpWagons", "bpVisitors"),
    vars: {},
    misconception,
  };
}
