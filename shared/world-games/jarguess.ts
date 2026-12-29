import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Guess the jar: pellets flash in a jar, the child guesses "about how many", then counts every pellet to check.
// The amounts stay close to their "about" number (never near a halfway point), so only one guess is defensible.

/** Pellets in one row of the jar, and the rows it holds. */
export const JAR_COLS = 6;
export const JAR_ROWS = 4;

export interface Pellet {
  /** Cell number, counted along the rows from the bottom of the jar. */
  cell: number;
  dx: number;
  dy: number;
}

export function jarGuess(rng: Rng, { tier }: Level): Ask {
  // Tier 1: two far-apart amounts and a jar of 10 to compare with. Tier 2: adds 20, with a jar of 5 only.
  // Tier 3: four amounts, no help. Every offered choice is the right one equally often.
  const anchors = byTier(tier, [5, 10], [5, 10, 20], [15, 5, 10, 20]);
  const offsets = byTier(tier, [0, -1, 1], [-1, 0, 1], [-1, 1, 0]);
  // One draw over every (amount, one fewer / exact / one more) pair. The list orders differ by tier, so the same
  // seed does not show the same kind of jar at every tier.
  const jar = ri(rng, 0, anchors.length * offsets.length - 1);
  const about = anchors[jar % anchors.length]!;
  const count = about + offsets[Math.floor(jar / anchors.length)]!;
  // Tier 1 piles the pellets row by row; later tiers leave a few gaps, so rows cannot simply be read off.
  const room = tier <= 1 ? count : Math.min(JAR_COLS * JAR_ROWS, count + 4);
  const cells = shuffle(rng, Array.from({ length: room }, (_, i) => i)).slice(0, count);
  const pellets: Pellet[] = cells.sort((a, b) => a - b).map((cell) => ({ cell, dx: ri(rng, -2, 2), dy: ri(rng, -2, 2) }));
  const choices = [...anchors].sort((a, b) => a - b).map((a) => ({ id: String(a), label: `§fl.about ${a}` }));
  const reference = byTier(tier, 10, 5, 0);
  return {
    game: "jarguess",
    payload: {
      pellets,
      choices,
      reference,
      words: {
        look: "§jar.look",
        again: "§jar.again",
        closed: "§jar.closed",
        guess: "§jar.guess",
        lock: "§jar.lock",
        pellet: "§jar.pellet",
        counted: "§jar.counted",
        mine: "§jar.mine",
        jar: "§jar.jar",
        sample: "§jar.sample",
      },
    },
    correctId: String(about),
    options: choices,
    prompt: "jarGuess",
    vars: {},
    misconception: Object.fromEntries(anchors.filter((a) => a !== about).map((a) => [String(a), a < about ? "guess-low" : "guess-high"])),
  };
}
