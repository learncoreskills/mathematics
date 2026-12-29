import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Turbo tens swap (Zoomia, G1): derive a tens fact from a number fact to 10.
// Tier 1: swap every ones cube of the fact for a ten-rod, then write all three numbers of the tens fact.
// Tier 2: the little fact is given, the tens fact (same order) has one gap in any place: build it with rods.
// Tier 3: no little fact: write it in ones, then build the gap with rods.
// Answers: `30|70|100` (tier 1), `70` (tier 2), `4|6|10|60` (tier 3).

export function tensTwin(rng: Rng, l: Level): Ask {
  const c = ri(rng, 5, 10);
  const a = pick(rng, Array.from({ length: c - 1 }, (_, i) => i + 1).filter((n) => n * 2 !== c));
  const b = c - a;
  const sub = ri(rng, 0, 1) === 1;
  const sign = sub ? "−" : "+";
  // The fact as read: a + b = c, or c − a = b.
  const fact: [number, number, number] = sub ? [c, a, b] : [a, b, c];
  const words = Object.fromEntries(
    ["cube", "rod", "rods", "addRod", "takeRod", "box", "empty", "key", "erase", "little", "tens", "gap"].map((k) => [k, `§tt.${k}`]),
  );
  const mode = l.tier <= 1 ? "swap" : l.tier === 2 ? "build" : "twin";

  let answer: string;
  // 0 marks a place the child fills (a tens number here is never 0).
  let tens: number[];
  const wrong: [string, string][] = [];
  if (mode === "swap") {
    answer = fact.map((n) => n * 10).join("|");
    tens = [0, 0, 0];
    wrong.push([fact.join("|"), "ones"], [[fact[0] * 10, fact[1] * 10, fact[2]].join("|"), "mixed"]);
  } else {
    // The tens fact keeps the order of the ones fact, so each number sits above its twin.
    const gap = ri(rng, 0, 2);
    const v = fact[gap]! * 10;
    tens = fact.map((n, i) => (i === gap ? 0 : n * 10));
    const built = (n: number): string => (mode === "twin" ? `${fact.join("|")}|${n}` : String(n));
    answer = built(v);
    wrong.push([built(v + 10), "more"], [built(v - 10), "less"]);
    if (mode === "twin") wrong.push([`${fact.map((n) => n * 10).join("|")}|${v}`, "tens-in-ones"]);
  }

  const label = (id: string): string => id.split("|").join(", ");
  const options = shuffle(rng, [answer, ...wrong.map(([id]) => id)]).map((id) => ({ id, label: label(id) }));
  return {
    game: "tenstwin",
    payload: {
      mode,
      sign,
      fact: mode === "twin" ? [] : fact,
      // The two parts of the little fact; for take-away the second part is the one taken.
      parts: mode === "twin" ? [] : sub ? [b, a] : [a, b],
      tens,
      words,
    },
    correctId: answer,
    options,
    prompt: `tt.${mode}`,
    vars: { fact: `${fact[0]} ${sign} ${fact[1]} = ${fact[2]}` },
    title: "fl.tenstwin",
    misconception: Object.fromEntries(wrong),
  };
}
