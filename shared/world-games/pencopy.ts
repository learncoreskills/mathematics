import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Cove Pen Robot (copy a figure on dot paper, Corner Cove): a picture is drawn on dot paper, and the child lines up arrow
// cards to make a pen robot draw the same picture on the empty paper beside it. One arrow draws to the next dot.
// Tier 1: across and up-down lines only, the star sits on the same dot on both papers. Tier 2: slanted lines too.
// Tier 3: longer boats, and the star sits on a DIFFERENT dot, so the copy must follow the lines, not the places.

export type PenMove = "R" | "UR" | "U" | "UL" | "L" | "DL" | "D" | "DR";
export type Dot = [number, number];

/** The paper, in dots. x grows to the right, y grows upwards. */
export const PEN_PAPER = { w: 7, h: 6 } as const;

export const PEN_STEP: Record<PenMove, Dot> = {
  R: [1, 0],
  UR: [1, 1],
  U: [0, 1],
  UL: [-1, 1],
  L: [-1, 0],
  DL: [-1, -1],
  D: [0, -1],
  DR: [1, -1],
};

const MIRROR: Record<PenMove, PenMove> = { R: "L", UR: "UL", U: "U", UL: "UR", L: "R", DL: "DR", D: "D", DR: "DL" };

export type PenFigureId =
  | ("flag" | "steamboat" | "crane" | "pier" | "barge" | "tugboat" | "mastboat" | "ferry" | "houseboat")
  | ("sailboat" | "fish" | "hut" | "rowboat" | "speedboat" | "pennant" | "trawler" | "cabinboat" | "kayak")
  | ("tallship" | "flagboat" | "steamer");

const figure = (id: PenFigureId, moves: string): { id: PenFigureId; moves: PenMove[] } => ({ id, moves: moves.split(" ") as PenMove[] });

export const PEN_FIGURES = [
  [
    figure("flag", "U U U R R D L L"),
    figure("steamboat", "R R R U L U L D L D"),
    figure("crane", "U U U R R D"),
    figure("pier", "R U R U R R"),
    figure("barge", "R R R R U L L L L D"),
    figure("tugboat", "R R R U L L U L D D"),
    figure("mastboat", "L D R R U L U U R D L"),
    figure("ferry", "R R R R U L U L L D L D"),
    figure("houseboat", "R R R U U L L D L D"),
  ],
  [
    figure("sailboat", "L DR R UR L L U U DR DR"),
    figure("fish", "UR R DR UR D D UL DL L UL"),
    figure("hut", "U U UR DR D D L L"),
    figure("rowboat", "DR R R UR L L L L"),
    figure("speedboat", "R R R UR L L UL L D D"),
    figure("pennant", "L D R R UR L L U U DR DL"),
    figure("trawler", "D DR R R UR U L L L L"),
    figure("cabinboat", "DR R R UR L U UL DL D L"),
    figure("kayak", "UR R R DR DL L L UL"),
  ],
  [
    figure("tallship", "L L DR R R UR L L U U DR DR"),
    // Starts at the foot of the mast: the whole deck and hull first, then the mast and its flag.
    figure("flagboat", "R R DL L L UL R R U U U R D L"),
    figure("steamer", "DR R R R UR L L U L D L L"),
  ],
];

/** The dots the pen visits, the start first. */
export function penDots(start: Dot, moves: readonly PenMove[]): Dot[] {
  const dots: Dot[] = [start];
  let [x, y] = start;
  for (const m of moves) {
    x += PEN_STEP[m][0];
    y += PEN_STEP[m][1];
    dots.push([x, y]);
  }
  return dots;
}

export const onPaper = ([x, y]: Dot): boolean => x >= 0 && y >= 0 && x < PEN_PAPER.w && y < PEN_PAPER.h;

/** The short lines of a drawing, each written the same way whichever way the pen went. */
function lines(start: Dot, moves: readonly PenMove[]): Set<string> {
  const dots = penDots(start, moves);
  return new Set(dots.slice(1).map((d, i) => [dots[i]!.join(","), d.join(",")].sort().join(" ")));
}

const within = (a: Set<string>, b: Set<string>): boolean => [...a].every((s) => b.has(s));

export type PenVerdict = "right" | "mirror" | "missing" | "extra" | "other";
export const PEN_VERDICTS: PenVerdict[] = ["right", "mirror", "missing", "extra", "other"];

/** Compare two drawings from the same start: only the lines count, not the order the pen drew them. */
export function judgeCopy(start: Dot, model: readonly PenMove[], drawn: readonly PenMove[]): PenVerdict {
  const want = lines(start, model);
  const got = lines(start, drawn);
  if (within(got, want) && within(want, got)) return "right";
  const flipped = lines(
    start,
    model.map((m) => MIRROR[m]),
  );
  if (within(got, flipped) && within(flipped, got)) return "mirror";
  if (within(got, want)) return "missing";
  return within(want, got) ? "extra" : "other";
}

/** Every start dot from which the whole drawing stays on the paper. */
function starts(moves: readonly PenMove[]): Dot[] {
  const all: Dot[] = [];
  for (let x = 0; x < PEN_PAPER.w; x++) for (let y = 0; y < PEN_PAPER.h; y++) if (penDots([x, y], moves).every(onPaper)) all.push([x, y]);
  return all;
}

export function penCopy(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 0, 1, 2);
  const shape = pick(rng, PEN_FIGURES[tier]!);
  const moves = ri(rng, 0, 1) === 1 ? shape.moves.map((m) => MIRROR[m]) : shape.moves;
  const fits = starts(moves);
  const modelStart = pick(rng, fits);
  const copyStart = tier < 2 ? modelStart : pick(rng, fits.filter(([x, y]) => x !== modelStart[0] || y !== modelStart[1]));
  const misconception: Record<string, string> = {};
  const options = PEN_VERDICTS.map((id) => {
    if (id !== "right") misconception[id] = id;
    return { id, label: `§pc.said.${id}` };
  });
  const arrows: PenMove[] = tier === 0 ? ["R", "U", "L", "D"] : ["R", "UR", "U", "UL", "L", "DL", "D", "DR"];
  return {
    game: "pencopy",
    payload: {
      figure: shape.id,
      moves,
      modelStart,
      copyStart,
      arrows,
      names: Object.fromEntries(arrows.map((a) => [a, `§pc.move.${a}`])),
      words: {
        model: "§pc.model",
        copy: "§pc.copy",
        picture: `§pc.pic.${shape.id}`,
        arrows: "§pc.arrows",
        program: "§pc.program",
        empty: "§pc.empty",
      },
    },
    correctId: "right",
    options,
    prompt: "pencopy",
    vars: {},
    title: "geo.pencopy",
    misconception,
  };
}
