import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Lantern Concert (translate a pattern with a key, Drumbeat Dell): a row of coloured lanterns glows in a pattern and a
// key card says which sound goes with which colour ("red = clap"). The child reads the key and plays the sound of each
// lantern on the pads, one lantern after the other. The key is GIVEN: there is one right answer.
// Tier 1: AB, two colours, words under the pictures. Tier 2: AAB, ABB or ABC, no words. Tier 3: longer units, a spare
// pair in the key that the row does not use, and often the other way round: a row of sounds painted back into colours
// (the key still reads colour = sound, so it has to be read backwards).

export interface LanternPiece {
  id: string;
  emoji: string;
  /** The spoken name, a strings token. */
  name: string;
  /** Pitch in Hz when played; 0 = silent (a colour). */
  tone: number;
}

const COLOURS: { key: string; emoji: string; en: string; fr: string }[] = [
  { key: "red", emoji: "🔴", en: "red", fr: "rouge" },
  { key: "blue", emoji: "🔵", en: "blue", fr: "bleu" },
  { key: "yellow", emoji: "🟡", en: "yellow", fr: "jaune" },
  { key: "green", emoji: "🟢", en: "green", fr: "vert" },
];

const SOUNDS: { key: string; emoji: string; tone: number; en: string; fr: string }[] = [
  { key: "clap", emoji: "👏", tone: 392, en: "clap", fr: "frappe des mains" },
  { key: "stomp", emoji: "🦶", tone: 196, en: "stomp", fr: "tape du pied" },
  { key: "drum", emoji: "🥁", tone: 262, en: "drum", fr: "tambour" },
  { key: "bell", emoji: "🔔", tone: 523, en: "bell", fr: "cloche" },
];

/** Every colour and sound name in one language, as strings entries `lantern.<key>`. */
export function lanternNames(lang: "en" | "fr"): Record<string, string> {
  return Object.fromEntries([...COLOURS, ...SOUNDS].map((p) => [`lantern.${p.key}`, lang === "en" ? p.en : p.fr]));
}

const colourPiece = (c: (typeof COLOURS)[number]): LanternPiece => ({ id: c.emoji, emoji: c.emoji, name: `§lantern.${c.key}`, tone: 0 });
const soundPiece = (s: (typeof SOUNDS)[number]): LanternPiece => ({ id: s.emoji, emoji: s.emoji, name: `§lantern.${s.key}`, tone: s.tone });

export interface LanternPair {
  from: LanternPiece;
  to: LanternPiece;
}

export function lanternConcert(rng: Rng, l: Level): Ask {
  const unit = pick(rng, byTier(l.tier, ["AB"], ["AAB", "ABB", "ABC"], ["AAB", "ABB", "ABC", "AABB", "ABBC", "ABAC"]));
  const kinds = new Set(unit).size;
  const repeats = l.tier <= 1 ? pick(rng, [2, 3]) : 2;
  const letters = Array.from({ length: unit.length * repeats }, (_, i) => "ABC".indexOf(unit[i % unit.length]!));
  // Tier 3's key has one pair more than the row uses.
  const pairCount = l.tier >= 3 ? kinds + 1 : kinds;
  const colours = shuffle(rng, COLOURS).slice(0, pairCount);
  const sounds = shuffle(rng, SOUNDS).slice(0, pairCount);
  const pairs: LanternPair[] = colours.map((c, i) => ({ from: colourPiece(c), to: soundPiece(sounds[i]!) }));
  const back = l.tier >= 3 && rng() < 0.5;
  const shownOf = (p: LanternPair): LanternPiece => (back ? p.to : p.from);
  const playedOf = (p: LanternPair): LanternPiece => (back ? p.from : p.to);

  const row = letters.map((k) => shownOf(pairs[k]!));
  const answer = letters.map((k) => playedOf(pairs[k]!));
  const keyPairs = shuffle(rng, pairs);
  const pads = shuffle(rng, pairs.map(playedOf));
  const id = (seq: LanternPiece[]): string => seq.map((x) => x.id).join(",");
  const label = (seq: LanternPiece[]): string => seq.map((x) => x.name).join(" + ");
  const correctId = id(answer);

  // The slips a child makes: the key read the wrong way round, one answer for everything, the key's order instead of
  // the row's, or one lantern wrong.
  const candidates: [LanternPiece[], string][] = [
    [letters.map((k) => playedOf(pairs[(k + 1) % pairCount]!)), "swapped"],
    [letters.map(() => answer[0]!), "one-sound"],
    [letters.map((_, i) => playedOf(keyPairs[i % keyPairs.length]!)), "key-order"],
    [answer.map((x, i) => (i === answer.length - 1 ? pads[(pads.findIndex((p) => p.id === x.id) + 1) % pads.length]! : x)), "one-slip"],
  ];
  const options = [{ id: correctId, label: label(answer) }];
  const misconception: Record<string, string> = {};
  for (const [seq, tag] of candidates) {
    const key = id(seq);
    if (options.some((o) => o.id === key)) continue;
    options.push({ id: key, label: label(seq) });
    misconception[key] = tag;
  }

  return {
    game: "lantern",
    payload: {
      row,
      key: keyPairs,
      pads,
      captions: l.tier <= 1,
      words: {
        lane: back ? "§lantern.lane.sound" : "§lantern.lane.colour",
        key: "§lantern.key",
        means: "§lantern.means",
        pads: "§lantern.pads",
        spot: "§lantern.spot",
        listen: "§lantern.listen",
      },
    },
    correctId,
    options,
    prompt: back ? "lanternBack" : "lantern",
    vars: {},
    title: "alg.lantern",
    misconception,
  };
}
