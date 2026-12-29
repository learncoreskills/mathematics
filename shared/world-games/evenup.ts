import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Even up the pieces (math words in play, Puzzleton): my pile and Owl's pile of puzzle pieces. The child first says
// how it is ("I have more" / "I have fewer" / "We have the same"), then makes both piles equal and says so.
// Tier 1: matching rows; only my pile changes, with a box of spare pieces. Tier 2: matching rows; pieces can only be
// given across, so both piles change at once. Tier 3: scattered pieces, big ones and small ones, given across.

export type EvenWord = "more" | "fewer" | "same";
export type PieceSize = "big" | "mid" | "small";

export interface EvenSide {
  who: "me" | "friend";
  name: string;
  face: string;
  /** `cell` places a piece on the scattered board (tier 3). */
  pieces: { size: PieceSize; cell: number }[];
}

/** The scattered board is 6 by 3. */
export const EVEN_CELLS = 18;
/** The most pieces my pile can hold when spare pieces come from the box. */
export const EVEN_MAX = 10;

const WORDS: EvenWord[] = ["more", "fewer", "same"];
const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** Pieces on each side at the start: `kind` 0 = I have more, 1 = I have fewer, 2 = the same. */
function counts(rng: Rng, tier: number, kind: number): { mine: number; theirs: number } {
  const sign = kind === 0 ? 1 : kind === 1 ? -1 : 0;
  if (tier <= 1) {
    const theirs = ri(rng, 3, 5);
    return { mine: theirs + sign * ri(rng, 1, 2), theirs };
  }
  // Given pieces keep the total, so the piles start the same distance above and below the fair share.
  const half = byTier(tier, 0, ri(rng, 3, 6), ri(rng, 4, 7));
  const d = sign * ri(rng, 1, byTier(tier, 1, 2, 3));
  return { mine: half + d, theirs: half - d };
}

export function evenUp(rng: Rng, l: Level): Ask {
  // One seed shows a different case at each tier.
  const kind = (ri(rng, 0, 2) + l.tier) % 3;
  const { mine, theirs } = counts(rng, l.tier, kind);
  const mode = l.tier <= 1 ? "box" : "give";
  const scattered = l.tier >= 3;
  const meBig = rng() < 0.5;
  const side = (who: EvenSide["who"], n: number): EvenSide => {
    const size: PieceSize = !scattered ? "mid" : (who === "me") === meBig ? "big" : "small";
    const cells = scattered ? shuffle(rng, upTo(EVEN_CELLS)).slice(0, n) : upTo(n);
    return {
      who,
      name: who === "me" ? "§mf.me" : "§mf.owl",
      face: who === "me" ? "🙂" : "🦉",
      pieces: cells.map((cell) => ({ size, cell })),
    };
  };
  const both = [side("me", mine), side("friend", theirs)];
  const sides = rng() < 0.5 ? both : [both[1]!, both[0]!];

  const truth = WORDS[kind]!;
  const goal = mode === "box" ? theirs : (mine + theirs) / 2;
  const correctId = `${truth}:${goal},${goal}`;
  // Every state the child can send: my pile 0..10 next to Owl's fixed pile, or every split of the pieces.
  const states: [number, number][] =
    mode === "box" ? upTo(EVEN_MAX + 1).map((m) => [m, theirs]) : upTo(mine + theirs + 1).map((m) => [m, mine + theirs - m]);
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const word of WORDS) {
    for (const [m, t] of states) {
      const id = `${word}:${m},${t}`;
      options.push({ id, label: `§mf.w.${word} (${m} | ${t})` });
      if (id !== correctId) misconception[id] = word === truth ? "uneven" : `truth-${truth}`;
    }
  }

  return {
    game: "evenup",
    payload: {
      mode,
      scattered,
      sides,
      cards: shuffle(rng, WORDS).map((w) => ({ id: w, name: `§mf.w.${w}` })),
      words: { say: "§mf.say", piece: "§mf.piece", add: "§mf.add", done: "§mf.done", lang: "§mf.lang" },
    },
    correctId,
    options: shuffle(rng, options),
    prompt: mode === "box" ? "evenUpBox" : "evenUpGive",
    vars: {},
    title: "psr.evenUp",
    misconception,
  };
}
