import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, opts, pick, ri, type Ask, type Level } from "./common.js";

// Which Takes Longer?: everyday activities compared by how long they take.
// Tier 1: two friends start together and the child watches which one keeps going (both bars hide when done).
// Tier 2: nothing to watch first; the child knows the two activities and predicts, with closer pairs.
// Tier 3: every card is compared with one starred activity and put on the shorter or the longer side.

/** size: 0 = a moment, 1 = a little while, 2 = many minutes, 3 = hours. Only different sizes are ever compared. */
export type LongSize = 0 | 1 | 2 | 3;

export interface LongThing {
  id: string;
  pic: string;
  size: LongSize;
}

export const LONG_THINGS: LongThing[] = [
  { id: "blink", pic: "👁️", size: 0 },
  { id: "clap", pic: "👏", size: 0 },
  { id: "hat", pic: "🧢", size: 0 },
  { id: "sneeze", pic: "🤧", size: 0 },
  { id: "hands", pic: "🧼", size: 1 },
  { id: "teeth", pic: "🪥", size: 1 },
  { id: "water", pic: "🥛", size: 1 },
  { id: "bath", pic: "🛁", size: 2 },
  { id: "dinner", pic: "🍽️", size: 2 },
  { id: "castle", pic: "🏰", size: 2 },
  { id: "film", pic: "🎬", size: 3 },
  { id: "night", pic: "🛌", size: 3 },
  { id: "school", pic: "🏫", size: 3 },
];

export type LongSide = "short" | "long";

const FRIENDS: [string, string][] = [["🐪", "🦊"], ["🦎", "🦉"], ["🦂", "🦅"]];

const ofSize = (size: number): LongThing[] => LONG_THINGS.filter((t) => t.size === size);

function card(t: LongThing): { id: string; pic: string; name: string } {
  return { id: t.id, pic: t.pic, name: `§hl.a.${t.id}` };
}

const words = (): Record<string, string> =>
  Object.fromEntries(["go", "again", "watching", "hidden", "which", "star", "moved", "tray", "how", "then", "lane"].map((k) => [k, `§hl.w.${k}`]));

/** Two activities: watched (tier 1, sizes far apart) or predicted (tier 2, neighbouring sizes). */
function duel(rng: Rng, mode: "watch" | "think"): Ask {
  let low: number;
  let high: number;
  if (mode === "watch") {
    low = ri(rng, 0, 1);
    high = ri(rng, low + 2, 3);
  } else {
    low = ri(rng, 0, 2);
    high = low + 1;
  }
  const short = pick(rng, ofSize(low));
  const long = pick(rng, ofSize(high));
  const askLong = rng() < 0.5;
  const pair = rng() < 0.5 ? [short, long] : [long, short];
  const right = askLong ? long : short;
  const wrong = askLong ? short : long;
  const friends = pick(rng, FRIENDS);
  return {
    game: "howlong",
    payload: {
      mode,
      cards: pair.map((t, i) => ({ ...card(t), friend: friends[i]!, run: t.id === long.id ? 3 : 1 })),
      sides: [],
      words: words(),
    },
    correctId: right.id,
    options: pair.map((t) => ({ id: t.id, label: `§hl.a.${t.id}` })),
    prompt: mode === "watch" ? (askLong ? "hlWatchLong" : "hlWatchShort") : askLong ? "hlThinkLong" : "hlThinkShort",
    vars: {},
    misconception: { [wrong.id]: askLong ? "pickedShort" : "pickedLong" },
    title: "tim.howlong",
  };
}

/** Three or four cards, each compared with the starred activity; how many go on each side changes every round. */
function benchmark(rng: Rng): Ask {
  const size = ri(rng, 1, 2);
  const star = pick(rng, ofSize(size));
  const shorter = shuffle(rng, LONG_THINGS.filter((t) => t.size < size));
  const longer = shuffle(rng, LONG_THINGS.filter((t) => t.size > size));
  const count = ri(rng, 3, 4);
  const nShort = ri(rng, 1, count - 1);
  // the neighbouring size always appears on both sides, so no card set is only far-apart pairs
  const near = (list: LongThing[], n: number): LongThing[] => {
    const first = list.find((t) => Math.abs(t.size - size) === 1)!;
    return [first, ...list.filter((t) => t !== first)].slice(0, n);
  };
  const cards = shuffle(rng, [...near(shorter, nShort), ...near(longer, count - nShort)]);
  const right: LongSide[] = cards.map((t) => (t.size < size ? "short" : "long"));
  const encode = (where: LongSide[]): string => cards.map((t, i) => `${t.id}=${where[i]!}`).join(",");
  const correct = encode(right);

  let fillings: LongSide[][] = [[]];
  for (let i = 0; i < cards.length; i++) fillings = fillings.flatMap((f) => (["short", "long"] as const).map((s) => [...f, s]));
  const misconception: Record<string, string> = {};
  for (const where of fillings) {
    const first = where.findIndex((s, i) => s !== right[i]);
    if (first < 0) continue;
    const flipped = where.every((s, i) => s !== right[i]);
    misconception[encode(where)] = flipped ? "flipped" : right[first] === "short" ? "wasShort" : "wasLong";
  }

  return {
    game: "howlong",
    payload: {
      mode: "sort",
      star: card(star),
      cards: cards.map(card),
      sides: (["short", "long"] as const).map((id) => ({ id, name: `§hl.s.${id}` })),
      words: words(),
    },
    correctId: correct,
    options: opts([correct, ...Object.keys(misconception)]),
    prompt: "hlSort",
    vars: {},
    misconception,
    title: "tim.howlong",
  };
}

export function howLong(rng: Rng, l: Level): Ask {
  return byTier(l.tier, () => duel(rng, "watch"), () => duel(rng, "think"), () => benchmark(rng))();
}
