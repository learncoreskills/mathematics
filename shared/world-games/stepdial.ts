import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Rule Machine (G1 number patterns and their rule): the machine prints a strip of boxes, the same jump from one box to
// the next. One flag says what a box must get. The child sets the jump on the dial and types the number of the last box.
// Tier 1: flag in the next box (one jump), add 1 to 5, within 20. Tier 2: flag two jumps away, add 2 to 6, within 30.
// Tier 3: flag three jumps away, the strip goes up or down, a longer strip, from 0 to 30.

export function stepDial(rng: Rng, l: Level): Ask {
  const boxes = byTier(l.tier, 4, 5, 6);
  const flagAt = byTier(l.tier, 1, 2, 3);
  const max = byTier(l.tier, 20, 30, 30);
  // The first draw of this generator is close for neighbouring small seeds (1, 2, 3), so it does not choose the rule.
  rng();
  const step = pick(rng, byTier(l.tier, [1, 2, 5, 3, 4], [3, 6, 2, 5, 4], [-3, 4, 2, -5, 5, -2, 3, -4]));
  const down = step < 0;
  const span = (boxes - 1) * Math.abs(step);
  const start = down ? ri(rng, span, max) : ri(rng, l.tier <= 1 ? 0 : 1, max - span);
  const at = (i: number, by = step): number => start + by * i;
  const flag = at(flagAt);
  const last = at(boxes - 1);
  const dials = byTier(l.tier, [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6], [-5, -4, -3, -2, 2, 3, 4, 5]);

  const correctId = `${step}:${last}`;
  const label = (by: number, n: number): string => `${by > 0 ? "+" : "−"}${Math.abs(by)} → ${n}`;
  const options = [{ id: correctId, label: label(step, last) }];
  const misconception: Record<string, string> = {};
  const slip = (by: number, n: number, tag: string): void => {
    const id = `${by}:${n}`;
    if (n < 0 || id === correctId || misconception[id] !== undefined) return;
    misconception[id] = tag;
    options.push({ id, label: label(by, n) });
  };
  slip(step, flag, "read-flag");
  slip(step, flag + step, "early");
  slip(step, last - step, "jumps");
  slip(step, last + step, "jumps");
  slip(step, last - 1, "count");
  slip(step, last + 1, "count");
  for (const d of dials) {
    if (d === step) continue;
    slip(d, at(boxes - 1, d), "flag-miss");
    slip(d, last, "flag-miss");
  }

  return {
    game: "stepdial",
    payload: {
      start,
      boxes,
      flagAt,
      flag,
      dials,
      words: {
        tape: "§stepdial.tape",
        box: "§stepdial.box",
        flag: "§stepdial.flag",
        empty: "§stepdial.empty",
        dial: "§stepdial.dial",
        rule: "§stepdial.rule",
        pad: "§stepdial.pad",
        print: "§stepdial.print",
      },
    },
    correctId,
    options,
    prompt: "stepdial",
    vars: { start, at: flagAt + 1, n: flag, last: boxes },
    title: "alg.stepdial",
    misconception,
  };
}
