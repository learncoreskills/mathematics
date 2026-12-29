import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Dot Snap (subitizing, Counting Creek): an otter turns cards one at a time; the child snaps every card that shows the
// same amount as the card before it, although it is drawn another way (pebbles, dice, fingers, frames). Above 5 every
// picture is "5 and some more". Tier 1: 1-5, the card before stays in view. Tier 2: 3-8, the card before is turned
// over, so the number is kept in mind. Tier 3: 4-10, unequal neighbours differ by just one and each card hides after a
// glance. The answer is the list of snapped card places (from 1), `-`-joined; "0" is no snap at all.

export type SnapKind = "pebbles" | "die" | "hands" | "frame";
export type SnapSlip = "missed" | "look" | "extra";

export interface SnapCard {
  kind: SnapKind;
  n: number;
  /** Pebbles only: the cells (0-8 of a 3 by 3 grid) that hold one. */
  cells: number[];
}

/** The snapped places as the answer string. */
export const snapAnswer = (places: number[]): string => (places.length === 0 ? "0" : [...places].sort((a, b) => a - b).join("-"));

const kindsFor = (n: number): SnapKind[] => (n <= 5 ? ["pebbles", "die", "hands", "frame"] : ["die", "hands", "frame"]);

const cellsFor = (rng: Rng, n: number): number[] => shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, n).sort((a, b) => a - b);

export function dotSnap(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, and nearby seeds can start alike.
  for (let skip = 0; skip < 7 + (tier - 1) * 211; skip++) ri(rng, 0, 1);
  const [lo, hi] = [[1, 5], [3, 8], [4, 10]][tier - 1] as [number, number];
  const length = tier === 3 ? 7 : 6;
  const later = Array.from({ length: length - 1 }, (_, i) => i + 2);
  const snaps = shuffle(rng, later).slice(0, ri(rng, 2, 3)).sort((a, b) => a - b);

  const cards: SnapCard[] = [];
  for (let place = 1; place <= length; place++) {
    const before = cards[place - 2];
    const same = before !== undefined && snaps.includes(place);
    let n: number;
    if (before === undefined) n = ri(rng, lo, hi);
    else if (same) n = before.n;
    else if (tier === 3) n = before.n === lo ? lo + 1 : before.n === hi ? hi - 1 : before.n + pick(rng, [-1, 1]);
    else n = pick(rng, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((v) => v !== before.n));

    const kinds = kindsFor(n);
    let kind: SnapKind;
    if (before === undefined) kind = pick(rng, kinds);
    // A match never looks the same: another picture, or the same pebbles lying differently.
    else if (same) kind = before.kind === "pebbles" && n >= 2 && n <= 4 && ri(rng, 1, 3) === 1 ? "pebbles" : pick(rng, kinds.filter((k) => k !== before.kind));
    // A different amount sometimes looks alike, so the kind of picture tells nothing.
    else kind = kinds.includes(before.kind) && ri(rng, 1, 10) <= 3 ? before.kind : pick(rng, kinds.filter((k) => k !== before.kind));

    let cells = kind === "pebbles" ? cellsFor(rng, n) : [];
    while (same && kind === "pebbles" && before.kind === "pebbles" && cells.join() === before.cells.join()) cells = cellsFor(rng, n);
    cards.push({ kind, n, cells });
  }

  const correctId = snapAnswer(snaps);
  const options: string[] = [];
  const misconception: Record<string, SnapSlip> = {};
  for (let mask = 0; mask < 2 ** later.length; mask++) {
    const chosen = later.filter((_, i) => Math.floor(mask / 2 ** i) % 2 === 1);
    const id = snapAnswer(chosen);
    options.push(id);
    if (id === correctId) continue;
    const wrong = chosen.filter((place) => !snaps.includes(place));
    misconception[id] = wrong.length === 0 ? "missed" : wrong.some((place) => cards[place - 1]!.kind === cards[place - 2]!.kind) ? "look" : "extra";
  }

  return {
    game: "dotsnap",
    payload: {
      cards,
      open: tier === 1,
      hide: tier === 3,
      words: {
        card: "§snap.card",
        before: "§snap.before",
        turned: "§snap.turned",
        covered: "§snap.covered",
        snap: "§snap.snap",
        next: "§snap.next",
        look: "§snap.look",
        again: "§snap.again",
        pile: "§snap.pile",
        pebbles: "§snap.pebbles",
        die: "§snap.die",
        hands: "§snap.hands",
        frame: "§snap.frame",
      },
    },
    correctId,
    options: options.map((id) => ({ id, label: id })),
    prompt: `dotsnap.${tier}`,
    vars: {},
    title: "ns.dotsnap",
    misconception,
  };
}
