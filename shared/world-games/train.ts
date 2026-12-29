import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Mend the train (AB patterns, Drumbeat Dell): a music train made of wagons, two instruments taking turns (A B A B ...).
// The train is not short of its end: it is damaged in the middle, and the child mends it by coupling instruments into
// its wagons (tap a wagon, then the instrument that goes in it). Only the train's own two instruments are in the depot,
// so nothing can be ruled out without reading the turns, and the start of the train (which instrument first) varies.
// Tier 1: one empty wagon in the middle of the train: fill the gap.
// Tier 2: a full train with one wrong instrument inside it: find it (two side by side are the same) and swap it.
// Tier 3: a longer damage: two empty wagons AND one wrong instrument; the child checks the whole train.

const POOL: { key: string; emoji: string; en: string; fr: string }[] = [
  { key: "drum", emoji: "🥁", en: "drum", fr: "tambour" },
  { key: "horn", emoji: "🎺", en: "trumpet", fr: "trompette" },
  { key: "keys", emoji: "🎹", en: "piano", fr: "piano" },
  { key: "bell", emoji: "🔔", en: "bell", fr: "cloche" },
  { key: "guitar", emoji: "🎸", en: "guitar", fr: "guitare" },
  { key: "violin", emoji: "🎻", en: "violin", fr: "violon" },
];

/** Every instrument name in one language, as strings entries `tr.<key>`. */
export function trainNames(lang: "en" | "fr"): Record<string, string> {
  return Object.fromEntries(POOL.map((p) => [`tr.${p.key}`, lang === "en" ? p.en : p.fr]));
}

type Car = { id: string; emoji: string; name: string };
const carOf = (p: (typeof POOL)[number]): Car => ({ id: p.key, emoji: p.emoji, name: `§tr.${p.key}` });

/** Every way to fill `n` wagons with the two instruments, as id lists. */
function trains(ids: [string, string], n: number): string[][] {
  return n === 0 ? [[]] : trains(ids, n - 1).flatMap((head) => ids.map((id) => [...head, id]));
}

export function mendTrain(rng: Rng, l: Level): Ask {
  const [a, b] = shuffle(rng, POOL).slice(0, 2).map(carOf) as [Car, Car];
  const length = byTier(l.tier, 6, 7, 7);
  const truth = Array.from({ length }, (_, i) => (i % 2 === 0 ? a.id : b.id));
  const otherOf = (id: string): string => (id === a.id ? b.id : a.id);

  // The damage always sits inside the train, with wagons on both sides to read.
  const inner = Array.from({ length: length - 2 }, (_, i) => i + 1);
  const wrong = l.tier >= 2 ? inner[ri(rng, 0, inner.length - 1)]! : -1;
  const free = shuffle(rng, Array.from({ length }, (_, i) => i).filter((i) => i !== wrong));
  const gaps = l.tier === 1 ? [inner[ri(rng, 0, inner.length - 1)]!] : l.tier === 3 ? free.slice(0, 2) : [];
  // An empty wagon is "" (the scene text must not carry a literal null).
  const start: string[] = truth.map((id, i) => (gaps.includes(i) ? "" : i === wrong ? otherOf(id) : id));

  const correctId = truth.join(",");
  const options: { id: string; label: string }[] = [{ id: correctId, label: correctId }];
  const misconception: Record<string, string> = {};
  for (const fill of trains([a.id, b.id], length)) {
    const id = fill.join(",");
    if (id === correctId) continue;
    options.push({ id, label: id });
    const takesTurns = fill.every((x, i) => i === 0 || x !== fill[i - 1]);
    // Only the wrong wagon was left as it was (the gaps are right): the child did not spot it.
    const missed = wrong >= 0 && fill.every((x, i) => (i === wrong ? x === start[i] : x === truth[i]));
    misconception[id] = takesTurns ? "wrong-start" : missed ? "missed-wrong" : "same-twice";
  }

  const kind = byTier(l.tier, "gap", "fix", "both");
  return {
    game: "couple",
    payload: {
      wagons: start,
      depot: shuffle(rng, [a, b]),
      words: { lane: "§train.lane", depot: "§train.depot", wagon: "§train.wagon", empty: "§train.empty", pickWagon: "§train.pickWagon", pickCar: "§train.pickCar" },
    },
    correctId,
    options,
    prompt: `patTrain.${kind}`,
    vars: {},
    title: `patTrain.${kind}`,
    misconception,
  };
}
