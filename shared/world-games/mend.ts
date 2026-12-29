import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Mend the rhythm (repeating patterns, Drumbeat Dell): a band loops one short unit of sounds ("clap stomp clap stomp ...").
// The child does two linked jobs on the SAME tune: (1) names the unit, by tapping the sounds that repeat, in order, into
// the repeat box; (2) mends the tune: taps a beat, then the sound that belongs there. The tune is damaged by a wrong
// sound, a missing sound, or both. The first repeat is always whole, and the generator checks that exactly ONE unit
// (up to three sounds, from the pads on screen) explains the tune, so the unit and the mend are never a guess.
// Tier 1: two sounds taking turns, one wrong beat, bars every pair and a ghost row that stamps the unit under the tune.
// Tier 2: AB, AAB or ABB, one wrong OR one missing beat, an extra stray pad, no bars or ghost row.
// Tier 3: also ABC; one wrong AND one missing beat; two stray pads.

const POOL: { key: string; emoji: string; en: string; fr: string }[] = [
  { key: "clap", emoji: "👏", en: "clap", fr: "mains" },
  { key: "stomp", emoji: "🦶", en: "stomp", fr: "pied" },
  { key: "drum", emoji: "🥁", en: "drum", fr: "tambour" },
  { key: "bell", emoji: "🔔", en: "bell", fr: "cloche" },
  { key: "horn", emoji: "🎺", en: "trumpet", fr: "trompette" },
  { key: "keys", emoji: "🎹", en: "piano", fr: "piano" },
];

/** Every sound's name in one language, as strings entries `mn.<key>`. */
export function mendNames(lang: "en" | "fr"): Record<string, string> {
  return Object.fromEntries(POOL.map((p) => [`mn.${p.key}`, lang === "en" ? p.en : p.fr]));
}

type Piece = { id: string; emoji: string; name: string };
const pieceOf = (p: (typeof POOL)[number]): Piece => ({ id: p.key, emoji: p.emoji, name: `§mn.${p.key}` });

export const MEND_MAX_UNIT = 3;

/** The answer id: the unit, then the whole mended tune. */
export const mendId = (unit: string[], row: string[]): string => `${unit.join(".")}|${row.join(".")}`;

/** Every sequence of 1 to `max` ids. */
function sequences(ids: string[], max: number): string[][] {
  let level: string[][] = [[]];
  const out: string[][] = [];
  for (let n = 1; n <= max; n++) {
    level = level.flatMap((head) => ids.map((id) => [...head, id]));
    out.push(...level);
  }
  return out;
}

/** Units that explain the tune: every sound that is there agrees with the unit, apart from at most `allowed` slips. */
export function readings(row: string[], ids: string[], allowed: number): string[][] {
  return sequences(ids, MEND_MAX_UNIT).filter((u) => row.filter((id, i) => id !== "" && id !== u[i % u.length]).length <= allowed);
}

export function mendBeat(rng: Rng, l: Level): Ask {
  const shapes = byTier(l.tier, ["AB"], ["AB", "AAB", "ABB"], ["ABB", "AAB", "ABC", "ABC", "AB"]);
  const paletteSize = byTier(l.tier, 2, 3, 4);
  for (let attempt = 0; attempt < 300; attempt++) {
    const shape = pick(rng, shapes);
    const len = shape.length;
    const letters = [...new Set(shape.split(""))];
    const palette = shuffle(rng, POOL).slice(0, Math.max(paletteSize, letters.length)).map(pieceOf);
    const ids = palette.map((p) => p.id);
    const unit = shape.split("").map((c) => ids[letters.indexOf(c)]!);
    const reps = shape === "AB" ? byTier(l.tier, 3, 4, 4) : 3;
    const n = len * reps;
    const truth = Array.from({ length: n }, (_, i) => unit[i % len]!);

    // The damage never touches the first repeat, so the unit is always shown whole once.
    const kind = byTier(l.tier, "wrong", rng() < 0.5 ? "wrong" : "gap", "both");
    const slots = shuffle(rng, Array.from({ length: n - len }, (_, i) => i + len));
    const first = slots[0]!;
    const second = slots.find((s) => Math.abs(s - first) > 1);
    if (kind === "both" && second === undefined) continue;
    const wrongAt = kind === "gap" ? -1 : first;
    const gapAt = kind === "gap" ? first : kind === "both" ? second! : -1;

    const damaged = truth.map((id, i) => (i === gapAt ? "" : i === wrongAt ? pick(rng, ids.filter((x) => x !== id)) : id));
    const slips = wrongAt >= 0 ? 1 : 0;
    // Exactly one unit explains what is shown: it is the right one.
    const found = readings(damaged, ids, slips);
    if (found.length !== 1 || found[0]!.join(".") !== unit.join(".")) continue;

    const correctId = mendId(unit, truth);
    const options: { id: string; label: string }[] = [{ id: correctId, label: correctId }];
    const misconception: Record<string, string> = {};
    const add = (id: string, tag: string): void => {
      if (id === correctId || misconception[id] !== undefined) return;
      options.push({ id, label: id });
      misconception[id] = tag;
    };

    // The right unit, and a tune that is off at one beat.
    for (let i = 0; i < n; i++) {
      for (const id of ids) {
        if (id === truth[i]) continue;
        const row = truth.map((x, j) => (j === i ? id : x));
        add(mendId(unit, row), i === wrongAt ? (id === damaged[i] ? "missed-wrong" : "wrong-fix") : i === gapAt ? "wrong-fill" : "changed-good");
      }
    }
    // The right tune, and a unit that is not the repeat.
    const rotations = new Set(unit.map((_, k) => [...unit.slice(k), ...unit.slice(0, k)].join(".")));
    for (const u of sequences(ids, MEND_MAX_UNIT)) {
      const text = u.join(".");
      if (text === unit.join(".")) continue;
      const prefixOfTune = u.every((x, i) => x === truth[i]);
      if (prefixOfTune && u.length < len) add(mendId(u, truth), "unit-short");
      else if (prefixOfTune && u.length > len) add(mendId(u, truth), "unit-long");
      else if (u.length === len && rotations.has(text)) add(mendId(u, truth), "unit-start");
    }

    return {
      game: "mend",
      payload: {
        row: damaged,
        pads: shuffle(rng, palette),
        maxUnit: MEND_MAX_UNIT,
        bars: l.tier <= 1 ? len : 0,
        stamp: l.tier <= 1,
        captions: l.tier <= 1,
        words: {
          unit: "§mend.unit",
          row: "§mend.row",
          pads: "§mend.pads",
          beat: "§mend.beat",
          empty: "§mend.empty",
          full: "§mend.full",
          pickUnit: "§mend.pickUnit",
          pickBeat: "§mend.pickBeat",
          pickPad: "§mend.pickPad",
        },
      },
      correctId,
      options,
      prompt: `patMend.${kind}`,
      vars: {},
      title: `patMend.${kind}`,
      misconception,
    };
  }
  // Unreachable in practice (the checks above pass within a few tries); a plain one-wrong-beat tune keeps the game alive.
  const [a, b] = shuffle(rng, POOL).slice(0, 2).map(pieceOf) as [Piece, Piece];
  const truth = Array.from({ length: 6 }, (_, i) => (i % 2 === 0 ? a.id : b.id));
  const at = ri(rng, 2, 5);
  const damaged = truth.map((id, i) => (i === at ? (id === a.id ? b.id : a.id) : id));
  const correctId = mendId([a.id, b.id], truth);
  return {
    game: "mend",
    payload: {
      row: damaged,
      pads: [a, b],
      maxUnit: MEND_MAX_UNIT,
      bars: 2,
      stamp: true,
      captions: true,
      words: { unit: "§mend.unit", row: "§mend.row", pads: "§mend.pads", beat: "§mend.beat", empty: "§mend.empty", full: "§mend.full", pickUnit: "§mend.pickUnit", pickBeat: "§mend.pickBeat", pickPad: "§mend.pickPad" },
    },
    correctId,
    options: [{ id: correctId, label: correctId }],
    prompt: "patMend.wrong",
    vars: {},
    title: "patMend.wrong",
    misconception: {},
  };
}
