import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Closed-up tune (repeating patterns, Drumbeat Dell): a band loops one short unit of sounds, but the tune has been
// squeezed: a beat fell out and the others closed up over it, or a stowaway beat slipped in. There is NO empty box to
// fill: the child must find where the loop breaks, then put a beat back in or take one out. The tune is meant to be
// `target` beats long, so counting tells the child which of the two jobs it is.
// Tier 1: AB only, a beat has fallen out (put it back); the repeat is shown on a card and every beat has its name.
// Tier 2: AB, AAB or ABB; a beat fell out OR an extra one slipped in (the question says which); a stray pad is on offer.
// Tier 3: also ABC; the question does not say which, so the child compares the beats counted with the beats wanted.

const POOL: { key: string; emoji: string; en: string; fr: string }[] = [
  { key: "drum", emoji: "🥁", en: "drum", fr: "tambour" },
  { key: "bell", emoji: "🔔", en: "bell", fr: "cloche" },
  { key: "horn", emoji: "🎺", en: "trumpet", fr: "trompette" },
  { key: "keys", emoji: "🎹", en: "piano", fr: "piano" },
  { key: "guitar", emoji: "🎸", en: "guitar", fr: "guitare" },
  { key: "violin", emoji: "🎻", en: "violin", fr: "violon" },
];

/** Every sound's name in one language, as strings entries `sp.<key>`. */
export function spliceNames(lang: "en" | "fr"): Record<string, string> {
  return Object.fromEntries(POOL.map((p) => [`sp.${p.key}`, lang === "en" ? p.en : p.fr]));
}

type Piece = { id: string; emoji: string; name: string };
const pieceOf = (p: (typeof POOL)[number]): Piece => ({ id: p.key, emoji: p.emoji, name: `§sp.${p.key}` });

export type SpliceKind = "drop" | "extra";

/** A tune that is one short unit (2 to `maxPeriod` sounds, not all the same) played again and again, at least twice. */
export function isLoop(row: string[], maxPeriod: number): boolean {
  for (let p = 2; p <= maxPeriod; p++) {
    if (row.length >= p * 2 && new Set(row.slice(0, p)).size > 1 && row.every((id, i) => id === row[i % p])) return true;
  }
  return false;
}

/** Every tune that is one change away from `row` (a sound put in for "drop", a beat taken out for "extra") and loops. */
export function loopsOneChangeAway(row: string[], kind: SpliceKind, ids: string[], maxPeriod: number): Set<string> {
  const out = new Set<string>();
  if (kind === "drop") {
    for (let at = 0; at <= row.length; at++) {
      for (const id of ids) {
        const next = [...row.slice(0, at), id, ...row.slice(at)];
        if (isLoop(next, maxPeriod)) out.add(next.join("."));
      }
    }
  } else {
    for (let at = 0; at < row.length; at++) {
      const next = row.filter((_, i) => i !== at);
      if (isLoop(next, maxPeriod)) out.add(next.join("."));
    }
  }
  return out;
}

type Force = { shape: string; kind: SpliceKind; maxPeriod: number; tier: number };

function build(rng: Rng, l: Level, force?: Force): Ask | null {
  const tier = force?.tier ?? l.tier;
  const shapes = byTier(tier, ["AB"], ["AB", "AB", "AAB", "ABB"], ["AB", "AAB", "ABB", "ABC"]);
  const shape = force?.shape ?? pick(rng, shapes);
  const len = shape.length;
  const letters = [...new Set(shape.split(""))];
  const padCount = byTier(tier, 2, 3, 4);
  const palette = shuffle(rng, POOL).slice(0, Math.max(padCount, letters.length)).map(pieceOf);
  const ids = palette.map((p) => p.id);
  const unit = shape.split("").map((c) => ids[letters.indexOf(c)]!);
  const n = byTier(tier, len * ri(rng, 3, 4), ri(rng, 7, 9), ri(rng, 8, 10));
  const kind: SpliceKind = force?.kind ?? (tier <= 1 ? "drop" : pick(rng, ["drop", "extra"] as const));
  const maxPeriod = force?.maxPeriod ?? byTier(tier, 2, 3, 3);

  const truth = Array.from({ length: n }, (_, i) => unit[i % len]!);
  // The damage never touches the first repeat and always has a beat after it, so the loop shows on both sides.
  const at = ri(rng, len, n - 2);
  const damaged = kind === "drop" ? truth.filter((_, i) => i !== at) : [...truth.slice(0, at), pick(rng, ids), ...truth.slice(at)];

  const correctId = truth.join(".");
  // The damaged tune must not already look like a loop, and exactly one change must make it one (so the child never guesses).
  if (isLoop(damaged, maxPeriod) || damaged.join(".") === correctId) return null;
  const fixes = loopsOneChangeAway(damaged, kind, ids, maxPeriod);
  if (fixes.size !== 1 || !fixes.has(correctId)) return null;

  const options: { id: string; label: string }[] = [{ id: correctId, label: correctId }];
  const misconception: Record<string, string> = {};
  const add = (row: string[], tag: string): void => {
    const id = row.join(".");
    if (id === correctId || misconception[id] !== undefined) return;
    options.push({ id, label: id });
    misconception[id] = tag;
  };
  const apart = (row: string[]): number => row.filter((id, i) => id !== truth[i]).length;

  add(damaged, "unchanged");
  for (let pos = 0; pos <= damaged.length; pos++) {
    for (const id of ids) {
      const next = [...damaged.slice(0, pos), id, ...damaged.slice(pos)];
      add(next, kind === "extra" ? "added-instead" : apart(next) === 1 ? "wrong-sound" : "wrong-place");
    }
  }
  for (let pos = 0; pos < damaged.length; pos++) {
    add(damaged.filter((_, i) => i !== pos), kind === "drop" ? "took-out" : "took-wrong");
  }

  const title = tier >= 3 ? "either" : kind;
  return {
    game: "splice",
    payload: {
      row: damaged,
      pads: shuffle(rng, palette),
      unit: tier <= 1 ? unit : [],
      target: n,
      captions: tier <= 1,
      counter: tier <= 2,
      words: {
        row: "§splice.row",
        pads: "§splice.pads",
        unit: "§splice.unit",
        target: "§splice.target",
        now: "§splice.now",
        beat: "§splice.beat",
        place: "§splice.place",
        takeOut: "§splice.takeOut",
        pickAny: "§splice.pickAny",
        pickPad: "§splice.pickPad",
        pickBeat: "§splice.pickBeat",
      },
    },
    correctId,
    options,
    prompt: `patSplice.${title}`,
    vars: { n },
    title: `patSplice.${title}`,
    misconception,
  };
}

export function spliceTune(rng: Rng, l: Level): Ask {
  for (let attempt = 0; attempt < 300; attempt++) {
    const ask = build(rng, l);
    if (ask !== null) return ask;
  }
  // Only reached if the checks above keep failing (they pass within a few tries): a plain two-sound tune keeps the game alive.
  for (let attempt = 0; attempt < 2000; attempt++) {
    const ask = build(rng, l, { shape: "AB", kind: "drop", maxPeriod: 2, tier: 1 });
    if (ask !== null) return ask;
  }
  throw new Error("splice: no well-posed tune found");
}
