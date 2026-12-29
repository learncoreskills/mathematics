import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Pick the Cutter (naming equal shares): the order is a NAME (halves, thirds, quarters, fifths); the child chooses the
// cutter that makes it and stamps the loaf. Every shelf holds, for each number of pieces on it, one fair cutter and one
// unfair cutter, so neither the piece count nor the fairness alone points at the answer.
// Tier 1: straight slices, an unfair cutter is plainly unfair.
// Tier 2: a loaf marked in little squares; fair pieces can have different shapes, unfair ones differ by two squares.
// Tier 3: two loaves and one shelf of six; the orders may be the same name, to be cut two different ways.
// The answer is one code per loaf, `+`-joined: the number of pieces then `e` (equal) or `u` (unequal), e.g. `4e+3e`.

export interface CutterPickPayload {
  /** The loaf in little squares; tier 1 is one row of 60 slivers, drawn without squares. */
  cols: number;
  rows: number;
  /** Each cutter: the piece (0, 1, …) that every square falls in, row by row. */
  cutters: number[][];
  loaves: number;
}

/** How many squares each piece has. */
export function pieceSizes(cutter: readonly number[]): number[] {
  const sizes: number[] = [];
  for (const p of cutter) sizes[p] = (sizes[p] ?? 0) + 1;
  return sizes;
}

export function cutterCode(cutter: readonly number[]): string {
  const sizes = pieceSizes(cutter);
  return `${sizes.length}${sizes.every((s) => s === sizes[0]) ? "e" : "u"}`;
}

const one = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;

/** The squares in a to-and-fro walk, so that any run of them is one connected piece. */
function walk(cols: number, rows: number, byColumn: boolean, flipX: boolean, flipY: boolean): number[] {
  const out: number[] = [];
  const outer = byColumn ? cols : rows;
  const inner = byColumn ? rows : cols;
  for (let a = 0; a < outer; a++) {
    for (let b = 0; b < inner; b++) {
      const along = a % 2 === 0 ? b : inner - 1 - b;
      const x = byColumn ? a : along;
      const y = byColumn ? along : a;
      out.push((flipY ? rows - 1 - y : y) * cols + (flipX ? cols - 1 - x : x));
    }
  }
  return out;
}

function fill(path: readonly number[], sizes: readonly number[]): number[] {
  const cells = Array<number>(path.length).fill(0);
  let at = 0;
  sizes.forEach((size, piece) => {
    for (let i = 0; i < size; i++) cells[path[at++]!] = piece;
  });
  return cells;
}

/** The same for two cuts that only differ by a mirror or a turn upside down. */
export function shapeKey(cells: readonly number[], cols: number): string {
  const rows = cells.length / cols;
  const keys = [0, 1, 2, 3].map((flip) => {
    const names = new Map<number, number>();
    return cells
      .map((_, i) => {
        const x = i % cols;
        const y = Math.floor(i / cols);
        const p = cells[(flip & 2 ? rows - 1 - y : y) * cols + (flip & 1 ? cols - 1 - x : x)]!;
        if (!names.has(p)) names.set(p, names.size);
        return names.get(p)!;
      })
      .join("");
  });
  return keys.sort()[0]!;
}

/** Every visibly different way to cut the loaf into `n` equal connected pieces. */
function fairCuts(rng: Rng, cols: number, rows: number, n: number): number[][] {
  const sizes = Array<number>(n).fill((cols * rows) / n);
  const found = new Map<string, number[]>();
  for (const byColumn of [false, true]) {
    for (const flipX of [false, true]) {
      for (const flipY of [false, true]) {
        const cells = fill(walk(cols, rows, byColumn, flipX, flipY), sizes);
        found.set(shapeKey(cells, cols), cells);
      }
    }
  }
  if (n === 4 && cols % 2 === 0 && rows % 2 === 0) {
    const blocks = Array.from({ length: cols * rows }, (_, i) => (i % cols < cols / 2 ? 0 : 1) + (i < (cols * rows) / 2 ? 0 : 2));
    found.set(shapeKey(blocks, cols), blocks);
  }
  return shuffle(rng, [...found.values()]);
}

/** A cut into `n` pieces where one piece gets `by` squares from another. */
function unfairCut(rng: Rng, cols: number, rows: number, n: number, by: number): number[] {
  const sizes = Array<number>(n).fill((cols * rows) / n);
  const [more, less] = shuffle(rng, sizes.map((_, i) => i));
  sizes[more!]! += by;
  sizes[less!]! -= by;
  return fill(walk(cols, rows, rng() < 0.5, rng() < 0.5, rng() < 0.5), sizes);
}

const gridFor = (counts: readonly number[]): [number, number] => (!counts.includes(5) ? [6, 4] : counts.includes(3) ? [6, 5] : [5, 4]);

export function cutterPick(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  let cols = 60;
  let rows = 1;
  let cutters: number[][];
  let wants: number[];

  if (level === 1) {
    const counts = shuffle(rng, [2, 3, 4]).slice(0, 2);
    wants = [counts[0]!];
    cutters = counts.flatMap((n) => [
      fill(walk(cols, rows, false, false, false), Array<number>(n).fill(cols / n)),
      unfairCut(rng, cols, rows, n, Math.floor(cols / n / 2)),
    ]);
  } else if (level === 2) {
    const counts = shuffle(rng, [2, 3, 4, 5]).slice(0, 2);
    wants = [counts[0]!];
    [cols, rows] = gridFor(counts);
    cutters = counts.flatMap((n) => [fairCuts(rng, cols, rows, n)[0]!, unfairCut(rng, cols, rows, n, 2)]);
  } else if (rng() < 0.5) {
    // Two loaves, the same name: each fair cut of that name is a different shape.
    const counts = shuffle(rng, [2, 3, 4, 5]).slice(0, 2);
    wants = [counts[0]!, counts[0]!];
    [cols, rows] = gridFor(counts);
    cutters = counts.flatMap((n) => [...fairCuts(rng, cols, rows, n).slice(0, 2), unfairCut(rng, cols, rows, n, randInt(rng, 1, 2))]);
  } else {
    const counts = shuffle(rng, one(rng, [[2, 3, 4], [2, 4, 5]]));
    wants = counts.slice(0, 2);
    [cols, rows] = gridFor(counts);
    cutters = counts.flatMap((n) => [fairCuts(rng, cols, rows, n)[0]!, unfairCut(rng, cols, rows, n, randInt(rng, 1, 2))]);
  }
  cutters = shuffle(rng, cutters);

  const correct = wants.map((n) => `${n}e`).join("+");
  const codes = cutters.map(cutterCode);
  // Everything the child can send: one cutter per loaf, never the same cutter twice.
  const sent =
    wants.length === 1
      ? codes
      : codes.flatMap((a, i) => codes.filter((_, j) => j !== i).map((b) => `${a}+${b}`));
  const misconception: Record<string, string> = {};
  for (const id of sent) {
    if (id === correct) continue;
    const bad = id.split("+").findIndex((code, i) => code !== `${wants[i]}e`);
    const code = id.split("+")[bad]!;
    misconception[id] = Number.parseInt(code, 10) === wants[bad] ? "equal" : `name${wants[bad]}`;
  }
  const label = (id: string): string =>
    id
      .split("+")
      .map((code) => (code.endsWith("e") ? `1/${code.slice(0, -1)}` : `${code.slice(0, -1)} ≠`))
      .join(" · ");

  const payload: CutterPickPayload = { cols, rows, cutters, loaves: wants.length };
  const two = wants.length === 2;
  return {
    game: "cutter-pick",
    payload: { ...payload },
    correctId: correct,
    options: shuffle(rng, [correct, ...Object.keys(misconception)]).map((id) => ({ id, label: label(id) })),
    prompt: level === 1 ? "cutterPick" : level === 2 ? "cutterPickOne" : wants[0] === wants[1] ? "cutterPickSame" : "cutterPickTwo",
    vars: {
      $a: level === 2 ? `cp.one${wants[0]}` : `cp.name${wants[0]}`,
      ...(two && { $b: `cp.name${wants[1]}` }),
    },
    misconception,
  };
}
