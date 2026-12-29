import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Tower Up, Tower Down (one more, one less, Counting Creek): a stone tower carries a sign with its number. The child
// puts one stone on or takes one off, then hangs the number that now fits.
// Tier 1: every stone is in view (1 to 10, in fives); one more or one less.
// Tier 2: the tower is wrapped (only the top stone shows), numbers to 20, often across a ten; also "the sign changed,
// change the stones to fit" (which includes "no change").
// Tier 3: also working backwards: Otter changed the tower, put it back the way it was.

export type TowerTask = "more" | "less" | "match" | "undoMore" | "undoLess";
export type TowerMove = "add" | "take" | "leave";

const MOVES: readonly TowerMove[] = ["add", "take", "leave"];
const moveOf = (step: number): TowerMove => (step > 0 ? "add" : step < 0 ? "take" : "leave");

function rollTask(rng: Rng, tier: number): TowerTask {
  return pick<TowerTask>(rng, byTier<TowerTask[]>(tier, ["more", "less"], ["more", "less", "match"], ["more", "less", "match", "undoMore", "undoLess"]));
}

/** What happens to the number: the step the child has to make. */
function rollStep(rng: Rng, task: TowerTask): number {
  if (task === "match") return pick(rng, [1, -1, 0]);
  return task === "more" || task === "undoLess" ? 1 : -1;
}

/** The number on the sign at the start; the tens (where the number words change) come up often. */
function rollNow(rng: Rng, tier: number, step: number): number {
  if (tier <= 1) return ri(rng, 1, step > 0 ? 9 : 10);
  const lo = tier === 2 ? 5 : 3;
  if (step > 0) return pick(rng, [9, ri(rng, lo, 19), ri(rng, lo, 19)]);
  if (step < 0) return pick(rng, [10, ri(rng, lo + 1, 20), ri(rng, lo + 1, 20)]);
  return ri(rng, lo, 19);
}

/**
 * Four different number plates, always with the answer and the old number. One or two plates lie past the answer
 * (smaller than one less, bigger than one more), so "hang the smallest" or "hang the biggest" does not work and the
 * answer's rank changes. Only 0 and 20 have nothing past them.
 */
function rollPlates(rng: Rng, now: number, target: number): number[] {
  const way = target < now ? -1 : 1;
  const fits = (n: number): boolean => n >= 0 && n <= 20;
  const past = [target + way, target + 2 * way].filter(fits).slice(0, pick(rng, [1, 2]));
  const behind = shuffle(rng, [now - way, now - 2 * way, now - 10 * way].filter(fits));
  // The last two only fill up next to 0 or 20, where one side runs out.
  const all = [...new Set([target, now, ...past, ...behind, target + 2 * way, target + 3 * way].filter(fits))];
  return shuffle(rng, all.slice(0, 4));
}

export function oneStone(rng: Rng, l: Level): Ask {
  const task = rollTask(rng, l.tier);
  const step = rollStep(rng, task);
  const now = rollNow(rng, l.tier, step);
  const target = now + step;
  const move = moveOf(step);

  const plates = rollPlates(rng, now, target);

  const undo = task === "undoMore" || task === "undoLess";
  const slip = (m: TowerMove, sign: number): string => {
    if (m !== move) {
      if (task === "match") return move === "leave" ? "same" : m === "leave" ? "nochange" : "wrongway";
      return undo ? "undo" : "move";
    }
    if (sign === now) return "oldsign";
    return Math.abs(sign - now) === 1 ? "signway" : "jump";
  };

  const correctId = `${move}>${String(target)}`;
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const m of MOVES)
    for (const sign of plates) {
      const id = `${m}>${String(sign)}`;
      options.push({ id, label: `§tower.${m} ${String(sign)}` });
      if (id !== correctId) misconception[id] = slip(m, sign);
    }

  return {
    game: "onestone",
    payload: {
      task,
      now,
      sign: task === "match" ? target : now,
      plates: task === "match" ? [] : plates,
      wrapped: l.tier >= 2,
      words: {
        tower: "§tower.tower",
        wrapped: "§tower.wrapped",
        add: "§tower.add",
        take: "§tower.take",
        added: "§tower.added",
        taken: "§tower.taken",
        same: "§tower.leave",
        sign: "§tower.sign",
        plates: "§tower.plates",
        plate: "§tower.plate",
      },
    },
    correctId,
    options,
    prompt: `tower.${task}`,
    vars: { n: now, m: target },
    title: "ns.onestone",
    misconception,
  };
}
