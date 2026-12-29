import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Build the Path (straight and curved lines): lay road pieces end to end from the house to the lighthouse,
// using exactly the asked number of straight and curved pieces.
// Tier 1: both places at the same height; flat straight pieces and big curves.
// Tier 2: the lighthouse is higher or lower, so sloping straight pieces and sloping curves appear.
// Tier 3: gentle curves and wiggles, five pieces, and the first piece's kind is set.

export type PathForm = "flat" | "up" | "down" | "arch" | "dip" | "gentle" | "wave" | "swoopUp" | "swoopDown";
export type PathKind = "straight" | "curved";
export type PathSlip = "manycurved" | "manystraight" | "first" | "height";

/** Heights run from 0 (low) to TOP (high). */
export const PATH_TOP = 2;

export const PATH_PIECES: Record<PathForm, { kind: PathKind; rise: number }> = {
  flat: { kind: "straight", rise: 0 },
  up: { kind: "straight", rise: 1 },
  down: { kind: "straight", rise: -1 },
  arch: { kind: "curved", rise: 0 },
  dip: { kind: "curved", rise: 0 },
  gentle: { kind: "curved", rise: 0 },
  wave: { kind: "curved", rise: 0 },
  swoopUp: { kind: "curved", rise: 1 },
  swoopDown: { kind: "curved", rise: -1 },
};

export interface PathRequest {
  straight: number;
  curved: number;
  first?: PathKind;
  start: number;
  goal: number;
}

const PALETTES: PathForm[][] = [
  ["flat", "arch", "dip", "wave"],
  ["flat", "up", "down", "arch", "swoopUp", "swoopDown"],
  ["flat", "up", "down", "gentle", "wave", "swoopUp", "swoopDown"],
];

export const pathHeight = (start: number, path: readonly PathForm[]): number => path.reduce((h, f) => h + PATH_PIECES[f].rise, start);

/** "right", or the first thing that is off: the counts, then the first piece, then where the road ends. */
export function judgePath(path: readonly PathForm[], want: PathRequest): PathSlip | "missing" | "right" {
  if (path.length !== want.straight + want.curved) return "missing";
  const straight = path.filter((f) => PATH_PIECES[f].kind === "straight").length;
  if (straight < want.straight) return "manycurved";
  if (straight > want.straight) return "manystraight";
  const head = path[0];
  if (want.first !== undefined && head !== undefined && PATH_PIECES[head].kind !== want.first) return "first";
  return pathHeight(want.start, path) === want.goal ? "right" : "height";
}

/** One road that answers the request, staying on the map; undefined when there is none. */
export function solvePath(palette: readonly PathForm[], want: PathRequest, path: PathForm[] = []): PathForm[] | undefined {
  if (path.length === want.straight + want.curved) return judgePath(path, want) === "right" ? path : undefined;
  for (const form of palette) {
    const next = [...path, form];
    const h = pathHeight(want.start, next);
    if (h < 0 || h > PATH_TOP) continue;
    const found = solvePath(palette, want, next);
    if (found !== undefined) return found;
  }
  return undefined;
}

function request(rng: Rng, tier: number): PathRequest {
  if (tier === 0) {
    const straight = ri(rng, 1, 2);
    const start = ri(rng, 0, PATH_TOP);
    return { straight, curved: 3 - straight, start, goal: start };
  }
  const start = ri(rng, 0, PATH_TOP);
  if (tier === 1) {
    const straight = ri(rng, 1, 3);
    const goal = pick(rng, [0, 1, 2].filter((h) => h !== start));
    return { straight, curved: 4 - straight, start, goal };
  }
  const straight = ri(rng, 2, 3);
  return { straight, curved: 5 - straight, first: pick(rng, ["straight", "curved"] as const), start, goal: ri(rng, 0, PATH_TOP) };
}

export function pathBuild(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 0, 1, 2);
  const want = request(rng, tier);
  const palette = shuffle(rng, PALETTES[tier]!);
  const slips: PathSlip[] = ["manycurved", "manystraight"];
  if (tier > 0) slips.push("height");
  if (want.first !== undefined) slips.push("first");
  const misconception: Record<string, string> = {};
  for (const slip of slips) misconception[slip] = slip;
  return {
    game: "pathbuild",
    payload: {
      palette,
      ...want,
      words: {
        flat: "§pb.flat",
        up: "§pb.up",
        down: "§pb.down",
        arch: "§pb.arch",
        dip: "§pb.dip",
        gentle: "§pb.gentle",
        wave: "§pb.wave",
        swoopUp: "§pb.swoopUp",
        swoopDown: "§pb.swoopDown",
        depot: "§pb.depot",
        road: "§pb.road",
        empty: "§pb.empty",
        house: "§pb.house",
        light: "§pb.light",
      },
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§pb.said.${id}` })),
    prompt: want.first === undefined ? "pathbuild" : `pathbuild.first.${want.first}`,
    vars: { s: want.straight, c: want.curved },
    title: "geo.pathbuild",
    misconception,
  };
}
