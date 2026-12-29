import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Near Double Detective (near doubles, Zoomia): a pit robot wrote notes such as "6 + 7, double 6 and one more, = 13".
// Exactly one total is wrong; the child taps that note and fixes it. Tier 1: small doubles with a picture of each clue.
// Tier 2: doubles up to 10, words only. Tier 3: four notes without clues; the child also writes the clue of the wrong one.

export type NearVerdict = "right" | "note" | "kept" | "total" | "clue";

export interface NearNote {
  a: number;
  b: number;
  shown: number;
  /** The clue "double `double` and one more / less" (absent in the top tier: the child writes it). */
  double?: number;
  more?: boolean;
}

export interface NearFix {
  note: number;
  total: number;
  double?: number;
  more?: boolean;
}

export const nearSlips = (hasClue: boolean): NearVerdict[] => (hasClue ? ["note", "kept", "total"] : ["note", "kept", "total", "clue"]);

export function judgeNear(notes: NearNote[], fix: NearFix): NearVerdict {
  const note = notes[fix.note];
  if (note === undefined || note.shown === note.a + note.b) return "note";
  const truth = note.a + note.b;
  if (fix.total === note.shown) return "kept";
  if (fix.total !== truth) return "total";
  if (note.double === undefined) {
    const d = fix.double;
    if (d === undefined || (d !== note.a && d !== note.b) || 2 * d + (fix.more ? 1 : -1) !== truth) return "clue";
  }
  return "right";
}

/** The smaller addends of a tier: the sum is `s + (s + 1)`. */
export const nearSmall = (tier: number): number[] => (tier <= 1 ? [2, 3, 4, 5, 6] : tier === 2 ? [5, 6, 7, 8, 9] : [4, 5, 6, 7, 8, 9]);

function rollNotes(rng: Rng, tier: number): NearNote[] {
  const count = tier >= 3 ? 4 : 3;
  for (;;) {
    const smalls = shuffle(rng, nearSmall(tier)).slice(0, count);
    // Both "one more" and "one less" are on every page of notes.
    const more = shuffle(rng, [true, false, ...smalls.slice(2).map(() => rng() < 0.5)]);
    const wrong = ri(rng, 0, count - 1);
    const truth = 2 * smalls[wrong]! + 1;
    // A wrong total is 2 away: it stays odd, like every near double, and never repeats another note's total.
    const offs = [truth - 2, truth + 2].filter((t) => t <= 20 && !smalls.some((s) => 2 * s + 1 === t));
    if (offs.length === 0) continue;
    const shown = pick(rng, offs);
    return smalls.map((s, i): NearNote => {
      const [a, b] = rng() < 0.5 ? [s, s + 1] : [s + 1, s];
      const total = i === wrong ? shown : 2 * s + 1;
      return tier >= 3 ? { a, b, shown: total } : { a, b, shown: total, double: more[i] ? s : s + 1, more: more[i]! };
    });
  }
}

export function nearDetective(rng: Rng, l: Level): Ask {
  const notes = rollNotes(rng, l.tier);
  const hasClue = l.tier < 3;
  const slips = nearSlips(hasClue);
  const words = ["more", "less", "note", "total", "double", "oneMore", "oneLess", "notes", "pickTotal", "pickDouble", "pickStep", "blank"];
  return {
    game: "neardetective",
    payload: { notes, picture: l.tier <= 1, words: Object.fromEntries(words.map((w) => [w, `§neardetective.${w}`])) },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§neardetective.slip.${id}` })),
    prompt: hasClue ? "nearSpot" : "nearRebuild",
    vars: {},
    title: "fl.neardetective",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
