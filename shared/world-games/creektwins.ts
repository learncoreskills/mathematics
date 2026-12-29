import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Numeral Twins (numerals 0-20, Counting Creek): lily pads carry numbers and ponds hold fish. The child draws a line
// from each number to the pond with that many fish. One card (a pond or a number) always has no twin, so the last
// line is never free: every pond still has to be counted.
// Tier 1: 3 lines, 0-6, loose fish. Tier 2: 4 lines, 3-12 in ten-boxes, numbers close together.
// Tier 3: 4 lines, up to 20, with a pair ten apart and a pair one apart.

export interface TwinPond {
  n: number;
  /** Where the fish of a loose pond swim, on a grid of 4 by 3. Empty for ten-boxes. */
  spots: number[];
}

/** The answer text for a set of lines: `number-fish`, smallest number first. */
export const twinsAnswer = (lines: [number: number, fish: number][]): string =>
  [...lines]
    .sort((a, b) => a[0] - b[0])
    .map(([a, b]) => `${a}-${b}`)
    .join("+");

/** Why a set of lines is wrong: the first of these that one of its bad lines shows. */
function slip(lines: [number, number][]): string {
  const bad = lines.filter(([a, b]) => a !== b);
  const has = (test: (a: number, b: number) => boolean): boolean => bad.some(([a, b]) => test(a, b));
  if (has((a, b) => a === 0 || b === 0)) return "zero";
  if (has((a, b) => Math.abs(a - b) === 10)) return "teen";
  if (has((a, b) => Math.abs(a - b) === 3 && (a + b === 15 || a + b === 35))) return "turned";
  if (has((a, b) => Math.abs(a - b) === 1)) return "near";
  return "other";
}

function values(rng: Rng, tier: number): number[] {
  if (tier === 1) {
    const some = shuffle(rng, [1, 2, 3, 4, 5, 6]);
    return ri(rng, 0, 2) === 0 ? [0, ...some.slice(0, 3)] : some.slice(0, 4);
  }
  if (tier === 2) {
    const base = ri(rng, 3, 7);
    return shuffle(rng, [0, 1, 2, 3, 4, 5].map((i) => base + i)).slice(0, 5);
  }
  const teen = ri(rng, 11, 20);
  const next = teen === 20 || ri(rng, 0, 1) === 0 ? teen - 1 : teen + 1;
  const must = [teen, teen - 10, next];
  const more = shuffle(rng, Array.from({ length: 11 }, (_, i) => 10 + i).filter((v) => !must.includes(v)));
  return [...must, ...more.slice(0, 2)];
}

export function creekTwins(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, and nearby seeds can start alike.
  for (let skip = 0; skip < 31 + (tier - 1) * 197; skip++) ri(rng, 0, 1);

  const all = shuffle(rng, values(rng, tier));
  const spare = ri(rng, 0, 1) === 0 ? "pond" : "number";
  const fewer = shuffle(rng, all.slice(1));
  const numbers = spare === "number" ? shuffle(rng, all) : fewer;
  const fish = spare === "pond" ? shuffle(rng, all) : fewer;
  const layout = tier === 1 ? "loose" : "frame";
  const ponds: TwinPond[] = fish.map((n) => ({
    n,
    spots: layout === "loose" ? shuffle(rng, Array.from({ length: 12 }, (_, i) => i)).slice(0, n) : [],
  }));

  // Every complete set of lines: each card of the shorter side takes a different partner.
  const short = spare === "pond" ? numbers : fish;
  const long = spare === "pond" ? fish : numbers;
  const sets: [number, number][][] = [];
  const build = (lines: [number, number][], used: number[]): void => {
    const from = short[lines.length];
    if (from === undefined) {
      sets.push(lines);
      return;
    }
    for (const to of long) {
      if (used.includes(to)) continue;
      build([...lines, spare === "pond" ? [from, to] : [to, from]], [...used, to]);
    }
  };
  build([], []);

  const correctId = twinsAnswer(short.map((n) => [n, n]));
  const tags: Record<string, string> = {};
  for (const lines of sets) {
    const id = twinsAnswer(lines);
    if (id !== correctId) tags[id] = slip(lines);
  }

  return {
    game: "creektwins",
    payload: {
      layout,
      numbers,
      ponds,
      words: {
        pad: "§creektwins.pad",
        pond: "§creektwins.pond",
        fish: "§creektwins.fish",
        numbers: "§creektwins.numbers",
        ponds: "§creektwins.ponds",
        joined: "§creektwins.joined",
        check: "§creektwins.check",
      },
    },
    correctId,
    options: [correctId, ...Object.keys(tags)].map((id) => ({ id, label: id })),
    prompt: `creektwins.${spare}`,
    vars: {},
    title: "ns.creektwins",
    misconception: tags,
  };
}
