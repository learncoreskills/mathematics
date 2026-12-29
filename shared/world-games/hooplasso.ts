import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { LassoHoop, LassoToken } from "../scenes/world/types.js";
import { byTier, opts, pick, ri, type Ask, type Level } from "./common.js";

// Hoop Lasso (Chartlands, sort by two properties in a Venn layout): the tokens lie still on the lawn and the child
// moves two hoops so that each holds exactly the tokens that fit its sign; tokens fitting both end up in the middle.
// Tier 1: colour and shape, a roomy middle. Tier 2: two of four properties (the others only distract), a small middle,
// more tokens in it and tokens with only one of the two properties right beside it. Tier 3: as tier 2, one sign says "not".

export const LASSO_COLS = 6;
export const LASSO_ROWS = 5;
export const LASSO_SIZE = 3;

export type Spot = [number, number];
type Trait = LassoHoop["trait"];

const VALUES: Record<Trait, readonly string[]> = {
  colour: ["red", "blue", "yellow"],
  shape: ["round", "square", "triangle"],
  stripes: ["striped", "plain"],
  size: ["big", "small"],
};

/** Every place a hoop can lie (its top-left square). */
export const LASSO_SPOTS: Spot[] = Array.from({ length: LASSO_COLS - LASSO_SIZE + 1 }, (_, x) =>
  Array.from({ length: LASSO_ROWS - LASSO_SIZE + 1 }, (_, y): Spot => [x, y]),
).flat();

export const inHoop = (t: { col: number; row: number }, at: Spot): boolean =>
  t.col >= at[0] && t.col < at[0] + LASSO_SIZE && t.row >= at[1] && t.row < at[1] + LASSO_SIZE;

export const fitsHoop = (t: LassoToken, h: LassoHoop): boolean => (t[h.trait] === h.value) !== h.not;

export type LassoVerdict = "right" | "middle" | "extra" | "missed";

export function judgeLasso(tokens: LassoToken[], hoops: LassoHoop[], at: Spot[]): LassoVerdict {
  const all = tokens.flatMap((t) => hoops.map((h, i) => ({ t, fits: fitsHoop(t, h), held: inHoop(t, at[i]!) })));
  if (all.every((c) => c.fits === c.held)) return "right";
  if (tokens.some((t) => hoops.every((h) => fitsHoop(t, h)) && !at.every((spot) => inHoop(t, spot)))) return "middle";
  return all.some((c) => c.held && !c.fits) ? "extra" : "missed";
}

/** The token as it is named aloud, from the translated words. Size is named only when sizes differ. */
export function tokenName(words: Record<string, string>, t: LassoToken, sized: boolean): string {
  return words["name"]!
    .replace("[size]", sized ? words[t.size]! : "")
    .replace("[stripes]", t.stripes === "striped" ? words["striped"]! : "")
    .replace("[colour]", words[t.colour]!)
    .replace("[shape]", words[t.shape]!)
    .replace(/\s+/g, " ")
    .trim();
}

const WORDS = ["name", "red", "blue", "yellow", "round", "square", "triangle", "striped", "big", "small", "choose", "hoop", "left", "right", "up", "down", "lawn", "row", "col"];

/** Where the two answer hoops lie, and a filled square for each token with the hoops it must be inside. */
function layout(rng: Rng, tight: boolean): { answer: [Spot, Spot]; cells: { col: number; row: number; held: [boolean, boolean] }[] } {
  const first = pick(rng, LASSO_SPOTS);
  // The squares both hoops cover: three or more when roomy, two to four when tight (never the same spot).
  const shared = (s: Spot): number => Math.max(0, LASSO_SIZE - Math.abs(s[0] - first[0])) * Math.max(0, LASSO_SIZE - Math.abs(s[1] - first[1]));
  const second = pick(rng, LASSO_SPOTS.filter((s) => (tight ? shared(s) >= 2 && shared(s) <= 4 : shared(s) >= 3 && shared(s) < LASSO_SIZE * LASSO_SIZE)));
  const answer: [Spot, Spot] = [first, second];
  const squares = shuffle(rng, Array.from({ length: LASSO_COLS * LASSO_ROWS }, (_, i) => ({ col: i % LASSO_COLS, row: Math.floor(i / LASSO_COLS) })));
  const heldAt = (s: { col: number; row: number }): [boolean, boolean] => [inHoop(s, first), inHoop(s, second)];
  const cells: { col: number; row: number; held: [boolean, boolean] }[] = [];
  const used = new Set<string>();
  const add = (s: { col: number; row: number }): void => {
    used.add(`${s.col},${s.row}`);
    cells.push({ ...s, held: heldAt(s) });
  };
  // Every part of the picture gets tokens: the middle, each hoop alone, and the lawn outside.
  const count = (): number => (tight ? 2 : ri(rng, 1, 2));
  // When tight, the tokens in one hoop only are near misses: they lie right beside the middle.
  const besideMiddle = (s: { col: number; row: number }): boolean =>
    squares.some((m) => heldAt(m)[0] && heldAt(m)[1] && Math.abs(m.col - s.col) <= 1 && Math.abs(m.row - s.row) <= 1);
  for (const [a, b, n] of [[true, true, count()], [true, false, count()], [false, true, count()], [false, false, tight ? 3 : 2]] as const) {
    const part = squares.filter((s) => heldAt(s)[0] === a && heldAt(s)[1] === b);
    (tight && a !== b ? part.filter(besideMiddle) : part).slice(0, n).forEach(add);
  }
  // Add tokens until no other spot for either hoop holds the same tokens.
  for (const h of [0, 1] as const) {
    for (const spot of LASSO_SPOTS) {
      if (spot[0] === answer[h][0] && spot[1] === answer[h][1]) continue;
      if (cells.some((c) => inHoop(c, spot) !== c.held[h])) continue;
      add(squares.find((s) => !used.has(`${s.col},${s.row}`) && inHoop(s, spot) !== heldAt(s)[h])!);
    }
  }
  return { answer, cells };
}

export function hoopLasso(rng: Rng, l: Level): Ask {
  // A seed gives every tier the same stream: skip ahead so each tier lays out its own puzzle.
  for (let skip = (l.tier - 1) * 97; skip > 0; skip--) rng();
  const pairs = byTier<[Trait, Trait][]>(
    l.tier,
    [["colour", "shape"]],
    [["colour", "shape"], ["colour", "stripes"], ["colour", "size"], ["shape", "stripes"], ["shape", "size"]],
    [["colour", "shape"], ["colour", "stripes"], ["colour", "size"], ["shape", "stripes"], ["shape", "size"]],
  );
  const traits = shuffle(rng, pick(rng, pairs)) as [Trait, Trait];
  const notAt = l.tier >= 3 ? pick(rng, [0, 1].filter((i) => traits[i] === "colour" || traits[i] === "shape")) : -1;
  const { answer, cells } = layout(rng, l.tier >= 2);

  const starts = shuffle(rng, LASSO_SPOTS.filter((s) => answer.every((a) => a[0] !== s[0] || a[1] !== s[1]))).slice(0, 2);
  const hoops = traits.map((trait, i): LassoHoop => {
    const value = trait === "stripes" ? "striped" : pick(rng, VALUES[trait]);
    const not = i === notAt;
    return { trait, value, not, sign: not ? `§hl.not.${value}` : `§hl.v.${value}`, start: starts[i]! };
  });

  const tokens = cells.map((c, n): LassoToken => {
    const look = (trait: Trait): string => {
      const i = hoops.findIndex((h) => h.trait === trait);
      const h = hoops[i];
      if (h) return pick(rng, VALUES[trait].filter((v) => (v === h.value) !== h.not ? c.held[i]! : !c.held[i]));
      if (l.tier <= 1) return trait === "stripes" ? "plain" : "big";
      return pick(rng, VALUES[trait]);
    };
    return { id: `t${n}`, col: c.col, row: c.row, colour: look("colour"), shape: look("shape"), stripes: look("stripes"), size: look("size") };
  });

  const slips: LassoVerdict[] = ["middle", "extra", "missed"];
  return {
    game: "hooplasso",
    payload: { tokens, hoops, sized: l.tier >= 2, words: Object.fromEntries(WORDS.map((w) => [w, `§hl.w.${w}`])) },
    correctId: "right",
    options: opts(["right", ...slips]),
    prompt: l.tier >= 3 ? "hlNot" : "hlBoth",
    vars: {},
    title: "hooplasso",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
