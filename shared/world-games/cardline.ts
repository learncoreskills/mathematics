import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Creek Card Line (order 0-10 and find the gap, Counting Creek): number cards were on a line of stepping stones and the
// creek took some. The child puts the cards left on the stones in counting order, leaves a stone empty for each lost
// card, then makes the lost card. Tier 1: 5 stones within 0-6, one lost, cards carry dots. Tier 2: 6 stones within 0-10,
// one lost, numerals only. Tier 3: 7 stones within 0-10, two lost. The first and last card are never lost, so the line
// has one reading.

export const CARD_MAX = 10;

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) give different lines.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));

const SHAPE = [
  { stones: 5, lost: 1, lastStart: 2 },
  { stones: 6, lost: 1, lastStart: 5 },
  { stones: 7, lost: 2, lastStart: 4 },
] as const;

export function cardLine(rng: Rng, l: Level): Ask {
  const { stones, lost, lastStart } = SHAPE[Math.min(3, Math.max(1, l.tier)) - 1]!;
  const start = from(rng, 0, lastStart);
  const line = Array.from({ length: stones }, (_, i) => start + i);
  const inner = Array.from({ length: stones - 2 }, (_, i) => i + 1);
  const gaps = shuffle(rng, inner).slice(0, lost).sort((a, b) => a - b);
  const kept = line.filter((_, i) => !gaps.includes(i));
  let cards = shuffle(rng, kept);
  if (cards.every((c, i) => c === kept[i])) cards = [...cards.slice(1), cards[0]!];

  const id = (values: number[]): string => values.join("-");
  const correctId = id(line);
  const found = new Map<string, string | undefined>([[correctId, undefined]]);
  const tag = (values: number[], name: string): void => {
    if (values.every((v) => v >= 0 && v <= CARD_MAX) && !found.has(id(values))) found.set(id(values), name);
  };
  tag([...line].reverse(), "lineBackward");
  // The cards pushed together, with the new card (or cards) put on the end.
  const max = line[stones - 1]!;
  const extra = Array.from({ length: lost }, (_, i) => i + 1);
  tag([...kept, ...extra.map((k) => max + k)], "gapAtEnd");
  tag([...extra.map((k) => start - (lost + 1 - k)), ...kept], "gapAtEnd");
  // The right stones left empty, but the wrong number made.
  for (const gap of gaps) {
    for (let n = 0; n <= CARD_MAX; n++) {
      if (n === line[gap]) continue;
      tag(line.map((v, i) => (i === gap ? n : v)), kept.includes(n) ? "madeTwice" : "madeSkip");
    }
  }
  if (lost === 2) tag(line.map((v, i) => (i === gaps[0] ? line[gaps[1]!]! : i === gaps[1] ? line[gaps[0]!]! : v)), "madeSwapped");

  const options = [...found.keys()].map((key) => ({ id: key, label: key.replaceAll("-", " ") }));
  const misconception: Record<string, string> = {};
  for (const [key, name] of found) if (name !== undefined) misconception[key] = name;

  return {
    game: "cardline",
    payload: {
      stones,
      cards,
      dots: l.tier <= 1,
      max: CARD_MAX,
      words: {
        card: "§cardline.card",
        stone: "§cardline.stone",
        make: "§cardline.make",
        making: "§cardline.making",
        small: "§cardline.small",
        big: "§cardline.big",
        waiting: "§cardline.waiting",
        line: "§cardline.line",
        picked: "§cardline.picked",
      },
    },
    correctId,
    options,
    prompt: lost === 1 ? "cardline.one" : "cardline.two",
    vars: {},
    title: "ns.cardline",
    misconception,
  };
}
