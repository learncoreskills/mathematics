import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Number Tags (numerals 0 to 20, Counting Creek): the child counts creek animals and writes the numeral on a tag.
// Tier 1: 0 to 10 in one ten-frame (an empty frame is 0). Tier 2: 10 to 20 in two ten-frames (a full ten and some
// more). Tier 3: 11 to 20 with no boxes: in uneven rows, or in a mixed pond where only one kind is counted.

export const TAG_THINGS = [
  { key: "duck", emoji: "🦆" },
  { key: "frog", emoji: "🐸" },
  { key: "fish", emoji: "🐟" },
  { key: "turtle", emoji: "🐢" },
  { key: "crab", emoji: "🦀" },
  { key: "shell", emoji: "🐚" },
] as const;

export type TagLayout = "one" | "two" | "rows" | "pond";

export interface TagThing {
  emoji: string;
  /** The thing's spoken name, a strings token. */
  name: string;
}

/** Spots of the mixed pond (5 columns by 5 rows). */
export const POND_SPOTS = 25;

const thing = (t: (typeof TAG_THINGS)[number]): TagThing => ({ emoji: t.emoji, name: `§numbertag.one.${t.key}` });

/** Uneven rows of 2 to 5 adding up to `n`, never all the same length, so the rows cannot be counted by fives. */
function unevenRows(rng: Rng, n: number): number[] {
  for (;;) {
    const rows: number[] = [];
    let left = n;
    while (left > 5) {
      const size = ri(rng, 2, Math.min(5, left - 2));
      rows.push(size);
      left -= size;
    }
    rows.push(left);
    if (new Set(rows).size > 1) return rows;
  }
}

export function numberTag(rng: Rng, l: Level): Ask {
  const layout: TagLayout = byTier<TagLayout>(l.tier, "one", "two", ri(rng, 0, 1) === 0 ? "rows" : "pond");
  const [main, ...others] = shuffle(rng, [...TAG_THINGS]);
  // Zero comes more often than one number in eleven: it is the answer children meet least.
  const zero = layout === "one" && ri(rng, 1, 7) === 1;
  const n = zero ? 0 : layout === "one" ? ri(rng, 1, 10) : layout === "two" ? ri(rng, 10, 20) : ri(rng, 11, 20);

  let things: TagThing[] = Array.from({ length: n }, () => thing(main!));
  let rows: number[] | undefined;
  let spots: number[] | undefined;
  let total = n;
  if (layout === "rows") rows = unevenRows(rng, n);
  if (layout === "pond") {
    // A few animals of other kinds to leave out of the count.
    const extra = ri(rng, 2, 4);
    const kinds = others.slice(0, 2);
    for (let i = 0; i < extra; i++) things.push(thing(pick(rng, kinds)));
    total = n + extra;
    things = shuffle(rng, things);
    // Where each animal floats, in reading order; the other spots are open water.
    spots = shuffle(rng, Array.from({ length: POND_SPOTS }, (_, i) => i))
      .slice(0, total)
      .sort((a, b) => a - b);
  }

  const correctId = String(n);
  const tags: Record<string, string> = {};
  const slip = (value: number, tag: string): void => {
    const id = String(value);
    if (value >= 0 && value <= 99 && id !== correctId && tags[id] === undefined) tags[id] = tag;
  };
  if (layout === "pond") slip(total, "all-things");
  if (n > 11) {
    const digits = Number([...correctId].reverse().join(""));
    // 20 reversed is "02", which the tag cannot hold.
    if (digits >= 10) slip(digits, "swapped");
    slip(n - 10, "no-ten");
  }
  if (n === 0) {
    slip(1, "none");
    slip(10, "none");
  } else {
    slip(n - 1, "missed");
    slip(n + 1, "twice");
  }

  return {
    game: "numbertag",
    payload: {
      layout,
      things,
      ...(rows !== undefined && { rows }),
      ...(spots !== undefined && { spots }),
      target: thing(main!),
      words: {
        group: "§numbertag.group",
        tag: "§numbertag.tag",
        keys: "§numbertag.keys",
        erase: "§numbertag.erase",
        check: "§numbertag.check",
        mark: "§numbertag.mark",
      },
    },
    correctId,
    options: [correctId, ...Object.keys(tags)].map((id) => ({ id, label: id })),
    prompt: layout === "pond" ? "numbertag.pond" : "numbertag",
    vars: { $things: `numbertag.many.${main!.key}` },
    title: "ns.numbertag",
    misconception: tags,
  };
}
