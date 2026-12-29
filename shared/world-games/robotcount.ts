import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Robot Skips a Number (count to 30): a robot says number words one at a time. The child stops it at the first word
// that is not the next one, then gives the word it should have said. Answer id: `<position of the stop>-<number>`.
// Tier 1: counts from 1, the word before stays visible, the robot only skips. Tier 2: starts between 8 and 19, only
// the current word is shown. Tier 3: crosses the twenties up to 30, and the robot may also say a word twice or jump
// to "thirty" (for thirteen or twenty).

export type Slip = "skip" | "repeat" | "tens";

const TOP = 30;

export function robotCount(rng: Rng, l: Level): Ask {
  const roll = ri(rng, 0, 3);
  let slip: Slip = l.tier >= 3 ? (roll === 0 ? "repeat" : roll === 1 ? "tens" : "skip") : "skip";
  let at: number;
  let expected: number;
  if (slip === "tens") {
    expected = ri(rng, 0, 1) === 0 ? 13 : 20;
    at = ri(rng, 2, 6);
  } else {
    at = ri(rng, 2, byTier(l.tier, 11, 9, 7));
    const start = byTier(l.tier, 1, ri(rng, 8, 19), ri(rng, 16, 23));
    expected = start + at;
    // Nothing comes after thirty to skip to.
    if (expected >= TOP && slip === "skip") slip = "repeat";
  }
  const start = expected - at;
  const said = Array.from({ length: at }, (_, i) => start + i);
  said.push(slip === "skip" ? expected + 1 : slip === "repeat" ? expected - 1 : TOP);
  // After its slip the robot keeps going for a few words, so the last word is not always the wrong one.
  const resume = slip === "skip" ? expected + 2 : slip === "repeat" ? expected : expected === 13 ? 14 : TOP + 1;
  const tail = ri(rng, 0, 3);
  for (let n = resume; n < resume + tail && n <= TOP; n++) said.push(n);

  // Every stop offers four numbers built the same way, so the choices never show where the slip is.
  const choices = said.map((word, i) => {
    if (i === 0) return [];
    const want = Math.min(TOP, said[i - 1]! + 1);
    const near = [word, want - 1, want + 1, want - 2, want + 2, want - 10, want + 10];
    const wrong = [...new Set(near)].filter((n) => n !== want && n >= 1 && n <= TOP);
    return shuffle(rng, [want, ...shuffle(rng, wrong).slice(0, 3)]);
  });

  const correctId = `${at}-${expected}`;
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  choices.forEach((list, i) => {
    for (const n of list) {
      const id = `${i}-${n}`;
      options.push({ id, label: `${i + 1} · ${n}` });
      if (id !== correctId) misconception[id] = i < at ? "early" : i > at ? "late" : n === said[at] ? "robot-word" : "not-next";
    }
  });

  const word = (key: string): string => `§robot.${key}`;
  return {
    game: "robotcount",
    payload: {
      said: said.map((n) => ({ n, word: `⟦w:${n}⟧` })),
      choices,
      trail: l.tier <= 1,
      words: {
        lang: word("lang"),
        next: word("next"),
        oops: word("oops"),
        hear: word("hear"),
        again: word("again"),
        back: word("back"),
        ask: word("ask"),
        stones: word("stones"),
      },
    },
    correctId,
    options,
    prompt: "robotcount",
    vars: { start },
    title: "ns.robotcount",
    misconception,
  };
}
