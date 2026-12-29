import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";
import { BASIC_SHAPES, geometry, type GobblerKind, type GobblerPiece } from "./gobbler.js";

// Shape Bingo: the caller says a shape NAME (no picture), and the child stamps every square of the card that holds
// that shape. The calls finish one line; the child then shouts bingo by naming every shape on that line.
// Tier 1: 3x3, upright shapes, one call. Tier 2: 3x3, two calls, turned shapes, ovals and rectangles on the card.
// Tier 3: 4x4, three calls, plus slanted diamonds.

type Basic = (typeof BASIC_SHAPES)[number];

/** Every row, column and diagonal of a `size` x `size` card. */
export function linesOf(size: number): number[][] {
  const n = [...Array(size).keys()];
  return [
    ...n.map((r) => n.map((c) => r * size + c)),
    ...n.map((c) => n.map((r) => r * size + c)),
    n.map((i) => i * size + i),
    n.map((i) => i * size + (size - 1 - i)),
  ];
}

/** The answer string: the squares stamped at each call, then the names shouted along the line. */
export const bingoId = (stamps: number[][], names: readonly string[]): string =>
  `${stamps.map((s) => [...s].sort((a, b) => a - b).join(".")).join("/")}|${names.join(".")}`;

interface Card {
  kinds: GobblerKind[];
  calls: Basic[];
  free: number;
  line: number[];
}

/** A card on which the calls (plus the free square) complete exactly one line. */
function deal(rng: Rng, tier: number): Card {
  const size = byTier(tier, 3, 3, 4);
  const calls = shuffle(rng, BASIC_SHAPES).slice(0, byTier(tier, 1, 2, 3)) as Basic[];
  const distractors: GobblerKind[] = byTier<GobblerKind[]>(tier, [], ["oval", "rectangle"], ["oval", "rectangle", "rhombus"]);
  const others: GobblerKind[] = [...BASIC_SHAPES.filter((k) => !calls.includes(k)), ...distractors];
  const lines = linesOf(size);
  for (;;) {
    const line = shuffle(rng, pick(rng, lines));
    const [free, ...rest] = line as [number, ...number[]];
    const outside = shuffle(rng, [...Array(size * size).keys()].filter((i) => !line.includes(i)));
    // How many squares outside the line stay unstamped, and so block the other lines.
    const blocking = byTier(tier, ri(rng, 5, 6), ri(rng, 4, 5), ri(rng, 6, 7));
    const stamped = new Set([free, ...rest, ...outside.slice(blocking)]);
    if (lines.filter((l) => l.every((i) => stamped.has(i))).length !== 1) continue;

    const kinds = new Array<GobblerKind>(size * size);
    kinds[free] = pick(rng, BASIC_SHAPES);
    // The line holds every called shape, so it is only complete after the last call.
    const onLine = shuffle(rng, rest.map((_, i) => calls[i % calls.length]!));
    rest.forEach((cell, i) => (kinds[cell] = onLine[i]!));
    outside.slice(blocking).forEach((cell) => (kinds[cell] = pick(rng, calls)));
    const fill = shuffle(rng, others);
    outside.slice(0, blocking).forEach((cell, i) => (kinds[cell] = fill[i % fill.length]!));
    return { kinds, calls, free, line: [...line].sort((a, b) => a - b) };
  }
}

export function shapeBingo(rng: Rng, l: Level): Ask {
  const { kinds, calls, free, line } = deal(rng, l.tier);
  const cells: GobblerPiece[] = kinds.map((kind, i) => ({
    id: `c${i}`,
    kind,
    ...geometry(rng, kind, l.tier),
    scale: l.tier <= 1 ? pick(rng, [0.85, 1]) : pick(rng, [0.6, 0.8, 1]),
    colour: ri(rng, 0, 4),
  }));
  const stamps = calls.map((call) => kinds.flatMap((k, i) => (k === call && i !== free ? [i] : [])));
  const names = line.map((i) => kinds[i]!);
  const correctId = bingoId(stamps, names);

  const slips = [
    "missed",
    ...[...BASIC_SHAPES, ...byTier<GobblerKind[]>(l.tier, [], ["oval", "rectangle"], ["oval", "rectangle", "rhombus"])].map((k) => `extra_${k}`),
    ...BASIC_SHAPES.map((k) => `named_${k}`),
  ];
  const options = [{ id: correctId, label: names.map((k) => `§bingo.n.${k}`).join(", ") }, ...slips.map((id) => ({ id, label: `§reason.${id}` }))];
  const words = Object.fromEntries(
    [
      "card", "caller", "call", "hear", "lang", "how", "check", "bingo", "names", "say", "free", "stamped",
      "n.circle", "n.triangle", "n.square",
      "d.circle", "d.triangle", "d.square", "d.oval", "d.rectangle", "d.rhombus",
    ].map((k) => [k, `§bingo.${k}`]),
  );

  return {
    game: "shapebingo",
    payload: { size: byTier(l.tier, 3, 3, 4), cells, free, line, calls, words },
    correctId,
    options,
    prompt: "bingo",
    vars: {},
    title: "geo.shapebingo",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
