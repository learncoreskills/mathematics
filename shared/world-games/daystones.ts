import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Day Stepping Stones: seven stones make one week-long path; the child puts the day names on them in order.
// Tier 1: the path starts on Monday or Sunday and three days are already there: carry the week on.
// Tier 2: only the first stone is filled, with a day in mid-week, so the path runs over the end of the week.
// Tier 3: only a stone inside the path is filled: days go both before it (backwards) and after it.
// Days: 0 = Monday ... 6 = Sunday (the shared `day.N` words).

const FRIENDS = ["🐪", "🦊", "🦎", "🦉"];
const GOALS = ["💧", "🌴", "⛺"];
const WORDS = ["how", "then", "take", "tray", "stone", "moved", "lang", "start", "end"];

const STONES = [0, 1, 2, 3, 4, 5, 6];

/** The seven days along the path, when the stone `at` holds `day`. */
export const weekPath = (day: number, at: number): number[] => STONES.map((i) => (day + i - at + 7) % 7);

/** Typical wrong paths, each with its slip. A given stone never moves. */
function slips(path: number[], given: number[], tier: number): Map<string, string> {
  const free = STONES.filter((i) => !given.includes(i));
  const out = new Map<string, string>();
  const right = path.join(",");
  const add = (next: number[], tag: string): void => {
    const id = next.join(",");
    if (id !== right && !out.has(id)) out.set(id, tag);
  };
  const fill = (days: number[]): number[] => {
    const next = [...path];
    free.forEach((stone, i) => (next[stone] = days[i]!));
    return next;
  };
  const days = free.map((i) => path[i]!);
  const anchor = given[0]!;
  // tier 3: said the week forwards on the stones that need it backwards
  if (tier >= 3) add([...path.slice(0, anchor).reverse(), ...path.slice(anchor)], "back");
  // tier 2: jumped back to Monday instead of carrying on from the first stone
  if (tier === 2) add(fill([...days].sort((a, b) => a - b)), "restart");
  // left one day out and added it at the end
  add(fill([...days.slice(1), days[0]!]), "skip");
  // two neighbouring days changed places
  for (let i = 0; i + 1 < free.length; i++) {
    if (free[i + 1] !== free[i]! + 1) continue;
    const next = [...days];
    [next[i], next[i + 1]] = [next[i + 1]!, next[i]!];
    add(fill(next), "swap");
  }
  return out;
}

export function dayStones(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const at = tier === 3 ? ri(rng, 2, 5) : 0;
  const anchorDay = tier === 1 ? pick(rng, [0, 6]) : tier === 2 ? ri(rng, 1, 5) : ri(rng, 0, 6);
  const path = weekPath(anchorDay, at);
  const given = tier === 1 ? [0, 1, 2] : [at];
  const missing = path.filter((_, i) => !given.includes(i));
  let tiles = shuffle(rng, missing);
  // never scattered already in order (or in exact reverse)
  const solved = [missing.join(","), [...missing].reverse().join(",")];
  while (solved.includes(tiles.join(","))) tiles = shuffle(rng, missing);

  const tile = (d: number): { id: string; name: string } => ({ id: String(d), name: `§day.${d}` });
  const wrong = slips(path, given, tier);
  const correct = path.join(",");
  const label = (id: string): string => id.split(",").map((d) => `§day.${d}`).join(" → ");
  return {
    game: "daystones",
    payload: {
      // an empty stone is a blank entry
      path: path.map((d, i) => (given.includes(i) ? tile(d) : { id: "", name: "" })),
      tiles: tiles.map(tile),
      friend: pick(rng, FRIENDS),
      goal: pick(rng, GOALS),
      words: Object.fromEntries(WORDS.map((k) => [k, `§ds.w.${k}`])),
    },
    correctId: correct,
    options: shuffle(rng, [correct, ...wrong.keys()]).map((id) => ({ id, label: label(id) })),
    prompt: tier === 1 ? "dsNext" : tier === 2 ? "dsWrap" : "dsMiddle",
    vars: { $first: `day.${path[0]!}`, $day: `day.${anchorDay}` },
    misconception: Object.fromEntries(wrong),
    title: "tim.daystones",
  };
}
