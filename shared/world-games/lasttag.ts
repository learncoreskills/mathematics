import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Last Number Tag (cardinality, Counting Creek): an otter counts animals one by one, one number word each, and the
// child picks the number tag that tells how many there are. The rack always holds more tags than were said, so "the
// biggest tag" is no shortcut. Tier 1: one group of 2-6, each counted animal keeps its tag. Tier 2: one group of 4-10,
// counted animals swim into the reeds, so only the counting words remain. Tier 3: two kinds are counted one after the
// other, each from one, and the child answers for one of them.

export type Slip = "other-kind" | "both-kinds" | "first-said" | "on-the-way" | "past-end";

const KINDS = [
  { key: "frog", emoji: "🐸" },
  { key: "duck", emoji: "🦆" },
  { key: "fish", emoji: "🐟" },
  { key: "turtle", emoji: "🐢" },
];

export function lastTag(rng: Rng, l: Level): Ask {
  const rack = Array.from({ length: byTier(l.tier, 6, 10, 10) }, (_, i) => i + 1);
  const first = ri(rng, byTier(l.tier, 2, 4, 2), rack.length);
  const counts = [first];
  if (l.tier >= 3) {
    // A second, different number from 2 to 10.
    const second = ri(rng, 2, rack.length - 1);
    counts.push(second >= first ? second + 1 : second);
  }
  const kinds = shuffle(rng, KINDS).slice(0, counts.length);
  const ask = ri(rng, 0, counts.length - 1);
  const answer = counts[ask]!;
  // `order[k]` is the place in the row the otter points at when it says k + 1: not always left to right.
  const groups = kinds.map((k, g) => ({
    emoji: k.emoji,
    name: `§tag.${k.key}`,
    order: shuffle(rng, Array.from({ length: counts[g]! }, (_, i) => i)),
  }));

  const misconception: Record<string, Slip> = {};
  const other = counts.length > 1 ? counts[1 - ask]! : undefined;
  const both = counts.length > 1 ? counts[0]! + counts[1]! : undefined;
  for (const n of rack) {
    if (n === answer) continue;
    misconception[String(n)] = n === other ? "other-kind" : n === both ? "both-kinds" : n === 1 ? "first-said" : n < answer ? "on-the-way" : "past-end";
  }

  return {
    game: "lasttag",
    payload: {
      groups,
      ask,
      rack,
      keep: l.tier <= 1,
      words: {
        lang: "§tag.lang",
        count: "§tag.count",
        again: "§tag.again",
        creek: "§tag.creek",
        reeds: "§tag.reeds",
        tags: "§tag.tags",
        sign: "§tag.sign",
      },
    },
    correctId: String(answer),
    options: rack.map((n) => ({ id: String(n), label: String(n) })),
    prompt: "lasttag",
    vars: { $kind: `tag.${kinds[ask]!.key}` },
    title: "ns.lasttag",
    misconception,
  };
}
