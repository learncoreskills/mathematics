import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, type Ask, type Level } from "./common.js";

// Copy the Shelf (copy an arrangement, Teddy Trail): a model shelf holds blocks in some places; the child fills an
// empty shelf so it matches, empty places included. Tier 1: 2 shelves of 3, three different blocks. Tier 2: 3 shelves
// of 3, four blocks with one kind twice and a spare kind in the tray. Tier 3: 3 shelves of 4, six blocks with two
// kinds twice. Every layout has one block above another and two blocks side by side; every shelf is used.

/** Block ids; each has its own shape, so none is told apart by colour alone. */
export const BLOCKS = ["r", "b", "y", "g", "p"] as const;

export interface ShelfTier {
  rows: number;
  cols: number;
  blocks: number;
  /** Different kinds of block in the model. */
  kinds: number;
  /** Kinds offered in the tray. */
  tray: number;
}

export const shelfTier = (tier: number): ShelfTier => ({
  rows: byTier(tier, 2, 3, 3),
  cols: byTier(tier, 3, 3, 4),
  blocks: byTier(tier, 3, 4, 6),
  kinds: byTier(tier, 3, 3, 4),
  tray: byTier(tier, 3, 4, 5),
});

const ROW_KEYS: Record<number, string[]> = { 2: ["top", "bottom"], 3: ["top", "middle", "bottom"] };

/** The answer string of a grid: shelves joined by `/`. */
export function shelfKey(cells: string[], cols: number): string {
  const shelves: string[] = [];
  for (let i = 0; i < cells.length; i += cols) shelves.push(cells.slice(i, i + cols).join(""));
  return shelves.join("/");
}

function fits(used: boolean[], t: ShelfTier, tier: number): boolean {
  const at = (r: number, c: number): boolean => used[r * t.cols + c] === true;
  const rows = Array.from({ length: t.rows }, (_, r) => r);
  const cols = Array.from({ length: t.cols }, (_, c) => c);
  const everyShelf = rows.every((r) => cols.some((c) => at(r, c)));
  const stacked = rows.slice(1).some((r) => cols.some((c) => at(r, c) && at(r - 1, c)));
  const sideBySide = rows.some((r) => cols.slice(1).some((c) => at(r, c) && at(r, c - 1)));
  if (!everyShelf || !stacked || !sideBySide) return false;
  if (tier < 3) return true;
  // The top tier also uses every column and leaves a space between two blocks on a shelf.
  const everyColumn = cols.every((c) => rows.some((r) => at(r, c)));
  const gap = rows.some((r) => cols.some((c) => !at(r, c) && cols.some((a) => a < c && at(r, a)) && cols.some((b) => b > c && at(r, b))));
  return everyColumn && gap;
}

const mirror = (cells: string[], cols: number): string[] => cells.map((_, i) => cells[i - (i % cols) + (cols - 1 - (i % cols))]!);
const upside = (cells: string[], cols: number): string[] => cells.map((_, i) => cells[cells.length - cols * (Math.floor(i / cols) + 1) + (i % cols)]!);

/** The whole group moved one place sideways, when no block would fall off. */
function shifted(cells: string[], cols: number, step: 1 | -1): string[] | undefined {
  const edge = step === 1 ? cols - 1 : 0;
  if (cells.some((v, i) => v !== "." && i % cols === edge)) return undefined;
  return cells.map((_, i) => ((i % cols) - step >= 0 && (i % cols) - step < cols ? cells[i - step]! : "."));
}

/** Every likely wrong shelf with the name of its slip; the first name a shelf gets is kept. */
function slips(model: string[], cols: number, tray: string[]): Map<string, string> {
  const right = shelfKey(model, cols);
  const out = new Map<string, string>();
  const add = (cells: string[] | undefined, tag: string): void => {
    if (cells === undefined) return;
    const key = shelfKey(cells, cols);
    if (key !== right && !out.has(key)) out.set(key, tag);
  };
  const set = (changes: [number, string][]): string[] => {
    const cells = [...model];
    for (const [i, v] of changes) cells[i] = v;
    return cells;
  };
  add(mirror(model, cols), "mirrored");
  add(upside(model, cols), "upside");
  add(shifted(model, cols, 1), "shifted");
  add(shifted(model, cols, -1), "shifted");
  model.forEach((v, i) => {
    if (v === ".") {
      for (const k of tray) add(set([[i, k]]), "extra");
      return;
    }
    add(set([[i, "."]]), "missing");
    for (const k of tray) add(set([[i, k]]), "block");
    model.forEach((w, j) => {
      if (w === ".") add(set([[i, "."], [j, v]]), Math.floor(i / cols) === Math.floor(j / cols) ? "place" : "shelf");
      else if (j > i) add(set([[i, w], [j, v]]), "swapped");
    });
  });
  return out;
}

export function copyShelf(rng: Rng, l: Level): Ask {
  const t = shelfTier(l.tier);
  const size = t.rows * t.cols;
  const all = Array.from({ length: size }, (_, i) => i);
  let places: number[];
  do {
    places = shuffle(rng, all).slice(0, t.blocks);
  } while (!fits(all.map((i) => places.includes(i)), t, l.tier));
  const tray = shuffle(rng, [...BLOCKS]).slice(0, t.tray);
  const kinds = shuffle(rng, tray).slice(0, t.kinds);
  // Every kind once, then the first ones again, so repeats come in pairs.
  const pieces = shuffle(rng, Array.from({ length: t.blocks }, (_, i) => kinds[i % t.kinds]!));
  const model: string[] = all.map(() => ".");
  places.forEach((place, i) => {
    model[place] = pieces[i]!;
  });
  const correctId = shelfKey(model, t.cols);
  const label = (key: string): string => key.split("/").map((shelf) => Array.from(shelf, (v) => (v === "." ? "§copyshelf.empty" : `§copyshelf.${v}`)).join(", ")).join(" / ");
  const wrong = slips(model, t.cols, tray);
  const options = [correctId, ...wrong.keys()].map((id) => ({ id, label: label(id) }));
  const rowKeys = ROW_KEYS[t.rows]!;
  return {
    game: "copyshelf",
    payload: {
      cols: t.cols,
      model,
      tray: tray.map((id) => ({ id, name: `§copyshelf.${id}` })),
      places: all.map((i) => `§copyshelf.${rowKeys[Math.floor(i / t.cols)]!}, §copyshelf.c${(i % t.cols) + 1}`),
      words: {
        model: "§copyshelf.model",
        yours: "§copyshelf.yours",
        tray: "§copyshelf.tray",
        empty: "§copyshelf.empty",
        off: "§copyshelf.off",
        hear: "§copyshelf.hear",
        lang: "§copyshelf.lang",
      },
    },
    correctId,
    options: shuffle(rng, options),
    prompt: "copyShelf",
    vars: {},
    title: "pos.copyshelf",
    misconception: Object.fromEntries(wrong),
  };
}
