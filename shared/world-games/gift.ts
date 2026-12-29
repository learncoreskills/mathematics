import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Song for a Friend (create your own pattern, Drumbeat Dell): a friend makes a wish (which sounds to use, and from
// tier 2 how long the repeating part is). The child invents the part, builds the whole song from it, then says the
// part ("my pattern goes drum, bell, bell"). Many songs are right, so the answer is judged by its structure.
// Tier 1: 2 sounds, 6 spots, a part of 2 or 3. Tier 2: 2 sounds, 9 spots, a part of 3.
// Tier 3: 3 sounds, 8 spots, a part of 4. One extra sound is always on offer that the friend did not ask for.

export interface GiftRule {
  /** The sounds the friend asked for: every one is used, and no other. */
  pieces: string[];
  /** The allowed lengths of the repeating part. */
  rounds: number[];
  /** How many spots the song has. */
  spots: number;
}

export type GiftVerdict = "ok" | "likes" | "norepeat" | "size" | "card";

/** The length of the shortest part that, said again and again, makes the song. */
export function shortestPart(song: string[]): number {
  let p = 1;
  while (p < song.length && !song.every((x, i) => i < p || x === song[i - p])) p++;
  return p;
}

/** Judges `song|card` (ids joined by "."): the first thing that is not right, or "ok". */
export function judgeGift(rule: GiftRule, answer: string): GiftVerdict {
  const [songText = "", cardText = ""] = answer.split("|");
  const song = songText.split(".");
  if (song.length !== rule.spots || song.some((x) => !rule.pieces.includes(x)) || rule.pieces.some((x) => !song.includes(x))) return "likes";
  const part = shortestPart(song);
  // A part must be heard twice before it is a repeating pattern.
  if (part * 2 > song.length) return "norepeat";
  if (!rule.rounds.includes(part)) return "size";
  return cardText === song.slice(0, part).join(".") ? "ok" : "card";
}

const SOUNDS: [id: string, emoji: string][] = [["drum", "🥁"], ["bell", "🔔"], ["horn", "🎺"], ["guitar", "🎸"], ["clap", "👏"]];
const FRIENDS: [id: string, emoji: string][] = [["frog", "🐸"], ["cat", "🐱"], ["bear", "🐻"], ["rabbit", "🐰"], ["panda", "🐼"], ["fox", "🦊"]];
/** Example parts per tier (A, B, C stand for the wished sounds), used for the one answer the engine shows. */
const EXAMPLES = [["AB", "ABB", "AAB"], ["AAB", "ABB", "ABA"], ["AABC", "ABCC", "ABAC"]];

export function giftSong(rng: Rng, l: Level): Ask {
  const sounds = shuffle(rng, SOUNDS);
  const liked = sounds.slice(0, byTier(l.tier, 2, 2, 3));
  const offered = shuffle(rng, sounds.slice(0, liked.length + 1));
  const rule: GiftRule = {
    pieces: liked.map(([id]) => id),
    rounds: byTier(l.tier, [2, 3], [3], [4]),
    spots: byTier(l.tier, 6, 9, 8),
  };
  const shape = pick(rng, byTier(l.tier, ...(EXAMPLES as [string[], string[], string[]])));
  const unit = [...shape].map((c) => rule.pieces["ABC".indexOf(c)]!);
  const song = Array.from({ length: rule.spots }, (_, i) => unit[i % unit.length]!);
  const correctId = `${song.join(".")}|${unit.join(".")}`;
  const slips: GiftVerdict[] = ["likes", "norepeat", "size", "card"];
  const [friend, face] = pick(rng, FRIENDS);
  const emoji = new Map(SOUNDS);
  const sound = (id: string) => ({ id, emoji: emoji.get(id)!, name: `§gift.${id}` });

  return {
    game: "gift",
    payload: {
      friend: { emoji: face, name: `§gift.${friend}` },
      liked: rule.pieces.map(sound),
      sounds: offered.map(([id]) => sound(id)),
      check: rule,
      words: {
        wish: "§gift.wish",
        size: `§gift.size${byTier(l.tier, "Any", "3", "4")}`,
        song: "§gift.song",
        sounds: "§gift.sounds",
        card: "§gift.card",
        say: "§gift.say",
        empty: "§gift.empty",
      },
    },
    correctId,
    options: [{ id: correctId, label: `${song.map((id) => emoji.get(id)!).join("")} (${unit.map((id) => emoji.get(id)!).join("")})` }, ...slips.map((s) => ({ id: s, label: `§gift.o.${s}` }))],
    prompt: "gift",
    vars: { $friend: `gift.to.${friend}` },
    title: "alg.gift",
    rule: { kind: "own", ...rule },
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
