import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";
import { BASIC_SHAPES, geometry, type GobblerKind, type GobblerPiece } from "./gobbler.js";

// Shape Sorter Box (naming circle, triangle, square): the lids of the toy box carry only NAMES, no outlines, so the
// child has to look at a toy, decide what it is called, and drop it through that lid. Matching outlines is impossible.
// Tier 1: four upright toys, three lids. Tier 2: five turned toys, and ovals or rectangles that belong in the basket.
// Tier 3: six toys, slanted diamonds too, always beside a square that is turned to look like a diamond.

export type SorterHole = (typeof BASIC_SHAPES)[number] | "basket";

export const holeFor = (kind: GobblerKind): SorterHole => BASIC_SHAPES.find((k) => k === kind) ?? "basket";

const OTHERS: Record<number, GobblerKind[]> = { 1: [], 2: ["oval", "rectangle"], 3: ["oval", "rectangle", "rhombus"] };

/** The shapes in the pile. The number of basket toys varies, so it never gives an answer away. */
function pile(rng: Rng, tier: number): GobblerKind[] {
  const others = OTHERS[byTier(tier, 1, 2, 3)]!;
  const size = byTier(tier, 4, 5, 6);
  const extra = tier <= 1 ? 0 : ri(rng, 1, tier === 2 ? 2 : 3);
  const odd: GobblerKind[] = Array.from({ length: extra }, () => pick(rng, others));
  // Tier 3 always sets a diamond against the turned square.
  if (tier >= 3) odd[0] = "rhombus";
  // All three names are needed; the rest of the pile repeats any of them.
  const basics: GobblerKind[] = [...BASIC_SHAPES];
  while (basics.length + odd.length < size) basics.push(pick(rng, BASIC_SHAPES));
  return shuffle(rng, [...basics, ...odd]);
}

export function sorterBox(rng: Rng, l: Level): Ask {
  const kinds = pile(rng, l.tier);
  const tipped = l.tier >= 3 ? kinds.indexOf("square") : -1;
  const toys: GobblerPiece[] = kinds.map((kind, i) => {
    const shape = geometry(rng, kind, l.tier);
    return {
      id: `t${i + 1}`,
      kind,
      ...shape,
      ...(i === tipped && { angle: 45 }),
      scale: l.tier <= 1 ? pick(rng, [0.85, 1]) : pick(rng, [0.6, 0.8, 1]),
      colour: ri(rng, 0, 4),
    };
  });

  const correctId = kinds.map(holeFor).join(".");
  // A toy that does not fit ends the turn, so a slip is "what that toy really was".
  const slips = [...BASIC_SHAPES, ...OTHERS[byTier(l.tier, 1, 2, 3)]!].map((k) => `is_${k}`);
  const options = [
    { id: correctId, label: kinds.map((k) => `§sorter.hole.${holeFor(k)}`).join(", ") },
    ...slips.map((id) => ({ id, label: `§reason.${id}` })),
  ];
  const words = Object.fromEntries(
    [
      "toys", "box", "lid", "toy", "hear", "lang", "how", "inside",
      "hole.circle", "hole.triangle", "hole.square", "hole.basket",
      "d.circle", "d.triangle", "d.square", "d.oval", "d.rectangle", "d.rhombus",
    ].map((k) => [k, `§sorter.${k}`]),
  );

  return {
    game: "sorterbox",
    payload: { toys, lids: shuffle(rng, BASIC_SHAPES), basket: l.tier >= 2, words },
    correctId,
    options,
    prompt: l.tier >= 2 ? "sorterbox.basket" : "sorterbox",
    vars: {},
    title: "geo.sorterbox",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
