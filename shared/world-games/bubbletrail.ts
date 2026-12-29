import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Pop-up bubbles (one more, one less, Counting Creek): each row shows a number and a "+1" or "−1" card, and the child
// pops the bubble with the new number. Every row has its own start, and no number appears twice among the starts and
// answers, so a row cannot be copied from another.
// Tier 1: one row up to 10, dots under the numbers, mostly one more. Tier 2: three rows up to 10, more and less mixed.
// Tier 3: three rows from 9 to 20: one crosses at 10, one crosses at 20 and one is in the teens.

interface BubbleRow {
  start: number;
  step: number;
}

const endOf = (r: BubbleRow): number => r.start + r.step;

const allDifferent = (rows: BubbleRow[]): boolean => new Set(rows.flatMap((r) => [r.start, endOf(r)])).size === rows.length * 2;

/** A row whose start and answer both lie from `lo` to `hi`. */
function rowIn(rng: Rng, lo: number, hi: number, step: number): BubbleRow {
  return { start: step > 0 ? ri(rng, lo, hi - 1) : ri(rng, lo + 1, hi), step };
}

function rollRows(rng: Rng, tier: number): BubbleRow[] {
  if (tier <= 1) return [rowIn(rng, 0, 10, pick(rng, [1, 1, -1]))];
  let rows: BubbleRow[];
  do {
    if (tier === 2) rows = Array.from({ length: 3 }, () => rowIn(rng, 0, 10, pick(rng, [1, -1])));
    else {
      const ten = pick(rng, [{ start: 9, step: 1 }, { start: 10, step: -1 }]);
      const twenty = pick(rng, [{ start: 19, step: 1 }, { start: 20, step: -1 }]);
      const step = pick(rng, [1, -1]);
      rows = shuffle(rng, [ten, twenty, { start: ri(rng, 11, 18), step }]);
    }
  } while (!allDifferent(rows) || (tier === 2 && rows.every((r) => r.step === rows[0]!.step)));
  return rows;
}

/** The bubbles on the water, one for each number: the answers, the likely slips, then other numbers of the range. */
function bubblesFor(rng: Rng, rows: BubbleRow[], size: number, lo: number, hi: number): number[] {
  const set = new Set(rows.map(endOf));
  const slips = rows.flatMap((r) => [r.start, r.start - r.step, r.start + 2 * r.step]);
  const others = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  for (const n of [...shuffle(rng, slips), ...shuffle(rng, others)]) if (set.size < size && n >= 0 && n <= 20) set.add(n);
  return shuffle(rng, [...set]);
}

const tagOf = (value: number, row: BubbleRow): string => (value === row.start ? "same-number" : value === row.start - row.step ? "wrong-way" : "too-far");

export function bubbleTrail(rng: Rng, l: Level): Ask {
  const rows = rollRows(rng, l.tier);
  const bubbles = bubblesFor(rng, rows, byTier(l.tier, 6, 8, 9), byTier(l.tier, 0, 0, 9), byTier(l.tier, 10, 10, 20));
  const answer = rows.map(endOf);
  const id = (values: number[]): string => values.join(">");
  const correctId = id(answer);
  const options = [{ id: correctId, label: answer.join(" , ") }];
  const misconception: Record<string, string> = {};
  // Named slips: the first wrong row decides the name. A later row keeps its right bubble unless that one is gone.
  rows.forEach((row, i) => {
    for (const value of bubbles) {
      if (value === answer[i] || answer.slice(0, i).includes(value)) continue;
      let found = [[...answer.slice(0, i), value]];
      for (const right of answer.slice(i + 1))
        found = found.flatMap((head) => (head.includes(right) ? bubbles.filter((n) => !head.includes(n)) : [right]).map((n) => [...head, n]));
      for (const values of found) {
        const key = id(values);
        if (key in misconception) continue;
        misconception[key] = tagOf(value, row);
        options.push({ id: key, label: values.join(" , ") });
      }
    }
  });
  const prompt = l.tier >= 2 ? "bubblerows" : rows[0]!.step === 1 ? "bubblemore" : "bubbleless";
  return {
    game: "bubbletrail",
    payload: {
      bubbles,
      rows,
      dots: l.tier <= 1,
      words: { rows: "§bubble.rows", pond: "§bubble.pond", bubble: "§bubble.bubble", next: "§bubble.next", empty: "§bubble.empty", more: "§bubble.more", less: "§bubble.less" },
    },
    correctId,
    options,
    prompt,
    vars: { n: rows[0]!.start },
    title: "ns.bubbletrail",
    misconception,
  };
}
