import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Rewind and play on (ABB and ABC patterns, Drumbeat Dell): a rhythm tape is torn at BOTH ends. Only a middle piece of the
// tape is left, and it starts part-way through a round. The child mends the tape on both sides: the beats that came BEFORE
// the piece (rewind) and the beats that come AFTER it (play on). Going back needs the whole round, not just "what follows
// what": in "clap stomp stomp" a stomp can follow a clap or a stomp, so only the round tells what came before.
// Tier 1: clap and stomp, round of 3 (A B B), 7 beats left, 1 torn beat before and 2 after, bars mark each round, names shown.
// Tier 2: A B B or A B C with 3 pads, 8 or 9 beats left, 2 torn beats before and 2 after, no bars, no names.
// Tier 3: A B B or A B C with 4 pads, 8 or 9 beats left, 3 torn beats before and 3 or 4 after.

export interface RewindPad {
  id: string;
  emoji: string;
  /** The pad's spoken name, a strings token. */
  name: string;
  /** Pitch in Hz when the pad is played. */
  tone: number;
}

const POOL: { key: string; emoji: string; tone: number; en: string; fr: string }[] = [
  { key: "clap", emoji: "👏", tone: 392, en: "clap", fr: "frappe des mains" },
  { key: "stomp", emoji: "🦶", tone: 196, en: "stomp", fr: "tape du pied" },
  { key: "drum", emoji: "🥁", tone: 262, en: "drum", fr: "tambour" },
  { key: "bell", emoji: "🔔", tone: 523, en: "bell", fr: "cloche" },
  { key: "horn", emoji: "🎺", tone: 330, en: "horn", fr: "trompette" },
  { key: "keys", emoji: "🎹", tone: 294, en: "piano keys", fr: "touches de piano" },
];

/** Every pad name in one language, as strings entries `rewind.<key>`. */
export function rewindNames(lang: "en" | "fr"): Record<string, string> {
  return Object.fromEntries(POOL.map((p) => [`rewind.${p.key}`, lang === "en" ? p.en : p.fr]));
}

const padOf = (p: (typeof POOL)[number]): RewindPad => ({ id: p.emoji, emoji: p.emoji, name: `§rewind.${p.key}`, tone: p.tone });

/**
 * Every tape that a repeating round of up to four beats can explain from the beats that are left: a round of `p` beats
 * explains the piece when the piece repeats every `p` beats and holds at least two rounds of it.
 */
export function explainTape(shown: string[], before: number, total: number): string[][] {
  const out: string[][] = [];
  for (let p = 1; p <= 4 && 2 * p <= shown.length; p++) {
    if (!shown.every((s, i) => i + p >= shown.length || s === shown[i + p])) continue;
    out.push(Array.from({ length: total }, (_, k) => shown[(((k - before) % p) + p) % p]!));
  }
  return out;
}

/** The wrong answer's misconception: which side is wrong, and how. Both sides are lists of pad ids, torn beats only. */
export function rewindTag(shown: string[], before: number, correct: string[], given: string[]): string | undefined {
  if (given.length !== correct.length || given.every((g, i) => g === correct[i])) return undefined;
  if (given.some((g) => !shown.includes(g))) return "other";
  const leftOk = given.slice(0, before).every((g, i) => g === correct[i]);
  const rightOk = given.slice(before).every((g, i) => g === correct[before + i]);
  if (!leftOk && rightOk) return "left";
  if (leftOk && !rightOk) {
    const last = shown[shown.length - 1]!;
    return given.slice(before).every((g) => g === last) ? "repeat" : "right";
  }
  return "both";
}

export function rewindTape(rng: Rng, l: Level): Ask {
  const padCount = byTier(l.tier, 2, 3, 4);
  const abc = l.tier >= 2 && pick(rng, [false, true]);
  const chosen = shuffle(rng, l.tier <= 1 ? POOL.slice(0, 2) : POOL).slice(0, padCount);
  const [a, b, c] = chosen as [(typeof POOL)[number], (typeof POOL)[number], (typeof POOL)[number]];
  const unit = (abc ? [a, b, c] : [a, b, b]).map((p) => p.emoji);
  const round = unit.length;
  const before = byTier(l.tier, 1, 2, 3);
  const after = byTier(l.tier, 2, 2, ri(rng, 3, 4));
  const kept = byTier(l.tier, 7, 8, 8) + (l.tier >= 2 ? ri(rng, 0, 1) : 0);
  const total = before + kept + after;

  // The piece must start at a random place of the round, and one round must be the only one that explains it.
  let phase = 0;
  let truth: string[] = [];
  for (let attempt = 0; attempt < 60; attempt++) {
    const tryPhase = attempt < 40 ? ri(rng, 0, round - 1) : 0;
    const tape = Array.from({ length: total }, (_, k) => unit[(k + tryPhase) % round]!);
    const ways = explainTape(tape.slice(before, before + kept), before, total);
    phase = tryPhase;
    truth = tape;
    if (ways.length > 0 && ways.every((w) => w.join("") === tape.join(""))) break;
  }

  const shown = truth.slice(before, before + kept);
  const row = truth.map((id, k) => (k >= before && k < before + kept ? id : ""));
  const correct = [...truth.slice(0, before), ...truth.slice(before + kept)];
  const correctId = correct.join(",");
  const nameOf = new Map(POOL.map((p) => [p.emoji, `§rewind.${p.key}`]));
  const label = (ids: string[]): string => ids.map((id) => nameOf.get(id)!).join(" + ");

  // Typical slips: copy the first beat backwards, repeat the last beat forwards, or both.
  const first = shown[0]!;
  const last = shown[shown.length - 1]!;
  const slipLeft = [...Array<string>(before).fill(first), ...correct.slice(before)];
  const slipRight = [...correct.slice(0, before), ...Array<string>(after).fill(last)];
  const slipBoth = [...Array<string>(before).fill(first), ...Array<string>(after).fill(last)];
  const options = [{ id: correctId, label: label(correct) }];
  const misconception: Record<string, string> = {};
  for (const wrong of [slipLeft, slipRight, slipBoth]) {
    const id = wrong.join(",");
    if (options.some((o) => o.id === id)) continue;
    options.push({ id, label: label(wrong) });
    const tag = rewindTag(shown, before, correct, wrong);
    if (tag !== undefined) misconception[id] = tag;
  }

  const bars = l.tier <= 1 ? Array.from({ length: total }, (_, k) => k).filter((k) => k > 0 && (k + phase) % round === 0) : [];
  return {
    game: "rewind",
    payload: {
      row,
      pads: shuffle(rng, chosen.map(padOf)),
      bars,
      captions: l.tier <= 1,
      words: {
        tape: "§rewind.tape",
        pads: "§rewind.pads",
        beat: "§rewind.beat",
        empty: "§rewind.empty",
        before: "§rewind.before",
        after: "§rewind.after",
        play: "§rewind.play",
      },
    },
    correctId,
    options,
    prompt: "rewind",
    vars: { n: before + after },
    title: "alg.rewind",
    misconception,
  };
}
