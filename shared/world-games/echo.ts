import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Echo the beat (AB patterns, Drumbeat Dell): the child hears and sees an A B A B beat, then plays the next beats on
// the pads. Tier 1: two pads (clap and stomp), 2 beats to play, the words are written under the beats. Tier 2: three
// pads (one is not in the beat), 3 beats, no words. Tier 3: three pads, 4 beats, no words, a longer beat to read.

export interface EchoPad {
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

/** Every pad name in one language, as strings entries `echo.<key>`. */
export function echoNames(lang: "en" | "fr"): Record<string, string> {
  return Object.fromEntries(POOL.map((p) => [`echo.${p.key}`, lang === "en" ? p.en : p.fr]));
}

const padOf = (p: (typeof POOL)[number]): EchoPad => ({ id: p.emoji, emoji: p.emoji, name: `§echo.${p.key}`, tone: p.tone });

/** The pads of a tier: the beat's two sounds (A, B) first and, from tier 2, a third pad that is not in the beat. */
function padsFor(rng: Rng, tier: number): EchoPad[] {
  if (tier <= 1) return shuffle(rng, POOL.slice(0, 2)).map(padOf);
  return shuffle(rng, POOL).slice(0, 3).map(padOf);
}

/** Every run of `n` pads. */
function runs(pads: EchoPad[], n: number): EchoPad[][] {
  return n === 0 ? [[]] : runs(pads, n - 1).flatMap((head) => pads.map((p) => [...head, p]));
}

export function echoBeat(rng: Rng, l: Level): Ask {
  const pads = padsFor(rng, l.tier);
  const [a, b] = pads as [EchoPad, EchoPad];
  const slots = byTier(l.tier, 2, 3, 4);
  // At least two full A B repeats are shown, so only one two-beat unit explains the beat; it ends on B or on A.
  const shownCount = byTier(l.tier, 4, 5, 6) + ri(rng, 0, 1);
  const at = (i: number): EchoPad => (i % 2 === 0 ? a : b);
  const shown = Array.from({ length: shownCount }, (_, i) => at(i));
  const answer = Array.from({ length: slots }, (_, i) => at(shownCount + i));
  const id = (seq: EchoPad[]): string => seq.map((x) => x.id).join(",");
  const correctId = id(answer);
  const options = [{ id: correctId, label: answer.map((x) => x.name).join(" + ") }];
  const misconception: Record<string, string> = {};
  for (const seq of runs(pads, slots)) {
    const key = id(seq);
    if (key === correctId) continue;
    options.push({ id: key, label: seq.map((x) => x.name).join(" + ") });
    const alternates = seq.every((x, i) => i === 0 || x.id !== seq[i - 1]!.id);
    misconception[key] = seq.some((x) => x.id !== a.id && x.id !== b.id) ? "other-pad" : alternates ? "wrong-start" : "same-twice";
  }
  return {
    game: "echo",
    payload: {
      shown,
      pads: shuffle(rng, pads),
      slots,
      captions: l.tier <= 1,
      words: { lane: "§echo.lane", pads: "§echo.pads", spot: "§echo.spot", listen: "§echo.listen" },
    },
    correctId,
    options,
    prompt: "echo",
    vars: { n: slots },
    title: "alg.echo",
    misconception,
  };
}
