import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Stage lights (AB patterns, Drumbeat Dell): two instruments take turns on a stage (A B A B ...). The band has played
// the first beats; the spots still to come are dark. The child lights every dark spot where ONE named instrument will
// play, so the pattern must be carried forward to places far from the last beat, not just to the next one.
// Tier 1: 4 dark spots, the beats carry their names and the turns are grouped in pairs.
// Tier 2: 6 dark spots, pictures only, no pairs drawn.
// Tier 3: 8 dark spots and a longer row to read.

const POOL: { key: string; emoji: string; en: string; fr: string; enThe: string; frThe: string }[] = [
  { key: "drum", emoji: "🥁", en: "drum", fr: "tambour", enThe: "the drum", frThe: "le tambour" },
  { key: "bell", emoji: "🔔", en: "bell", fr: "cloche", enThe: "the bell", frThe: "la cloche" },
  { key: "horn", emoji: "🎺", en: "trumpet", fr: "trompette", enThe: "the trumpet", frThe: "la trompette" },
  { key: "keys", emoji: "🎹", en: "piano", fr: "piano", enThe: "the piano", frThe: "le piano" },
  { key: "guitar", emoji: "🎸", en: "guitar", fr: "guitare", enThe: "the guitar", frThe: "la guitare" },
  { key: "violin", emoji: "🎻", en: "violin", fr: "violon", enThe: "the violin", frThe: "le violon" },
];

/** Every instrument name in one language, as strings entries `lt.<key>` (the noun) and `lt.the.<key>` (with its article). */
export function lightNames(lang: "en" | "fr"): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of POOL) {
    out[`lt.${p.key}`] = lang === "en" ? p.en : p.fr;
    out[`lt.the.${p.key}`] = lang === "en" ? p.enThe : p.frThe;
  }
  return out;
}

type Piece = { id: string; emoji: string; name: string; the: string };
const pieceOf = (p: (typeof POOL)[number]): Piece => ({ id: p.key, emoji: p.emoji, name: `§lt.${p.key}`, the: `§lt.the.${p.key}` });

/** Every row of `n` dark (o) and lit (x) spots. */
function rows(n: number): string[] {
  return n === 0 ? [""] : rows(n - 1).flatMap((head) => [`${head}x`, `${head}o`]);
}

export function stageLights(rng: Rng, l: Level): Ask {
  const [a, b] = shuffle(rng, POOL).slice(0, 2).map(pieceOf) as [Piece, Piece];
  // At least two full A B repeats are shown, ending on A or on B, so the spots never start in the same place.
  const shownCount = byTier(l.tier, 4, 5, 6) + ri(rng, 0, 1);
  const spots = byTier(l.tier, 4, 6, 8);
  const at = (i: number): Piece => (i % 2 === 0 ? a : b);
  const target = ri(rng, 0, 1) === 0 ? a : b;
  const shown = Array.from({ length: shownCount }, (_, i) => at(i));
  const correctId = Array.from({ length: spots }, (_, j) => (at(shownCount + j).id === target.id ? "x" : "o")).join("");
  const flipped = correctId.replace(/./g, (c) => (c === "x" ? "o" : "x"));

  // Every other row of lights is a slip: the two instruments mixed up (right turns, wrong sound), spots left dark,
  // extra spots lit, or turns that are not taken.
  const options: { id: string; label: string }[] = [{ id: correctId, label: correctId }];
  const misconception: Record<string, string> = {};
  for (const id of rows(spots)) {
    if (id === correctId) continue;
    options.push({ id, label: id });
    const chars = [...id];
    misconception[id] =
      id === flipped
        ? "wrong-start"
        : chars.every((c, i) => c === "o" || correctId[i] === "x")
          ? "missed-some"
          : chars.every((c, i) => c === "x" || correctId[i] === "o")
            ? "extra-some"
            : "off-turns";
  }

  return {
    game: "lights",
    payload: {
      shown,
      target,
      spots,
      captions: l.tier <= 1,
      pairs: l.tier <= 1,
      words: { lane: "§lt.lane", stage: "§lt.stage", target: "§lt.target", spot: "§lt.spot", lit: "§lt.lit", dark: "§lt.dark" },
    },
    correctId,
    options,
    prompt: "lights",
    vars: { target: target.the },
    title: "alg.lights",
    misconception,
  };
}
