import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, uniqOpts, type Ask, type Level } from "./common.js";

// Cottage Count Sort (conservation of number, Counting Creek): groups of gnomes stand in a line, a ring, a clump or
// wide apart, and the child sends every group to the cottage for that many. Groups that look different belong together.
// Tier 1: 3-8 gnomes, 2 cottages two apart, doors with a number and dots. Tier 2: 6-13, 3 cottages one apart, numbers
// only. Tier 3: 11-20, 2 cottages one apart, no numbers: the gnomes who live in each yard must be counted too. It has
// only 3 groups (two for one cottage, one for the other), so the big numbers do not turn into a long counting chore.

export type GnomeShape = "line" | "ring" | "clump" | "wide";
export type GnomeSpot = [x: number, y: number];

const SHAPES: readonly GnomeShape[] = ["line", "ring", "clump", "wide"];

/** Where `n` gnomes stand, in percent of a square; no two closer than a gnome is wide. */
export function gnomeSpots(rng: Rng, shape: GnomeShape, n: number): GnomeSpot[] {
  const each = Array.from({ length: n }, (_, i) => i);
  const round = (x: number, y: number): GnomeSpot => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  if (shape === "line") {
    // One line, or for big groups a few lines of up to seven.
    const lines = Math.ceil(n / 7);
    const per = Math.ceil(n / lines);
    return each.map((i) => {
      const row = Math.floor(i / per);
      const inRow = Math.min(per, n - row * per);
      return round(50 + 13.5 * ((i % per) - (inRow - 1) / 2), 50 + 18 * (row - (lines - 1) / 2));
    });
  }
  if (shape === "ring") {
    const start = (ri(rng, 0, 11) * Math.PI) / 6;
    const radius = n <= 8 ? 32 : 42;
    return each.map((i) => {
      const a = start + (i / n) * 2 * Math.PI;
      return round(50 + radius * Math.cos(a), 50 + radius * Math.sin(a));
    });
  }
  if (shape === "clump") {
    const turn = (ri(rng, 0, 11) * Math.PI) / 6;
    return each.map((i) => {
      const r = 7.8 * Math.sqrt(i + 0.3);
      return round(50 + r * Math.cos(turn + i * 2.4), 50 + r * Math.sin(turn + i * 2.4));
    });
  }
  // Wide: far-apart places of a 5 by 5 grid, each a little off its line.
  const cells = shuffle(rng, Array.from({ length: 25 }, (_, i) => i)).slice(0, n);
  return cells.map((c) => round(10 + 20 * (c % 5) + ri(rng, -3, 3), 10 + 20 * Math.floor(c / 5) + ri(rng, -3, 3)));
}

export function cottageSort(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, and nearby seeds can start alike.
  for (let skip = 0; skip < 29 + (tier - 1) * 211; skip++) ri(rng, 0, 1);

  const step = byTier(tier, 2, 1, 1);
  const houses = byTier(tier, 2, 3, 2);
  const low = ri(rng, byTier(tier, 3, 6, 11), byTier(tier, 6, 11, 19));
  const counts = shuffle(rng, Array.from({ length: houses }, (_, i) => low + i * step));
  const total = byTier(tier, 4, 5, 3);
  // Every cottage gets at least one group; the rest land anywhere.
  const homes = shuffle(rng, [...counts.keys(), ...Array.from({ length: total - houses }, () => ri(rng, 0, houses - 1))]);

  // Groups of the same cottage never share a shape, so equal amounts always look different.
  const free = counts.map(() => shuffle(rng, [...SHAPES]));
  // Often a small group stands wide apart and a big one squeezes together, so looks mislead.
  const tricks = new Map<number, GnomeShape>();
  if (ri(rng, 0, 2) > 0) {
    tricks.set(counts.indexOf(low), "wide");
    tricks.set(counts.indexOf(low + (houses - 1) * step), "clump");
  }
  const cards = homes.map((home, i) => {
    const shapes = free[home]!;
    const wanted = tricks.get(home);
    tricks.delete(home);
    const at = wanted === undefined ? 0 : Math.max(0, shapes.indexOf(wanted));
    const shape = shapes.splice(at, 1)[0] ?? pick(rng, SHAPES);
    return { id: `c${String(i)}`, shape, spots: gnomeSpots(rng, shape, counts[home]!) };
  });

  const doors = counts.map((n, i) => ({
    id: `h${String(i)}`,
    number: tier < 3 ? n : 0,
    dots: tier === 1,
    yard: tier === 3 ? gnomeSpots(rng, pick(rng, SHAPES), n) : [],
  }));

  const answer = (at: number[]): string => at.map((home, i) => `c${String(i)}=h${String(home)}`).join(",");
  const correctId = answer(homes);
  const misconception: Record<string, string> = {};
  // The slip of one group sent to another cottage is named after how that group stands.
  cards.forEach((card, i) => {
    for (let other = 0; other < houses; other++) {
      if (other !== homes[i]) misconception[answer(homes.map((h, j) => (j === i ? other : h)))] = card.shape;
    }
  });

  const word = (key: string): string => `§cottagesort.${key}`;
  return {
    game: "cottagesort",
    payload: {
      cards,
      doors,
      words: {
        group: word("group"),
        groups: word("groups"),
        cottage: word("cottage"),
        gnome: word("gnome"),
        yard: word("yard"),
        mat: word("mat"),
        send: word("send"),
        done: word("done"),
      },
    },
    correctId,
    options: uniqOpts([correctId, ...Object.keys(misconception)]),
    prompt: tier === 3 ? "cottagesort.yard" : "cottagesort",
    vars: {},
    title: "ns.cottagesort",
    misconception,
  };
}
