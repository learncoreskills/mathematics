import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, opts, pick, ri, type Ask, type Level } from "./common.js";

/** Moments of a day whose order every child knows, from waking up to bedtime. */
export const TW_DAY = [
  { id: "wake", emoji: "⏰" },
  { id: "breakfast", emoji: "🥣" },
  { id: "school", emoji: "🚌" },
  { id: "lunch", emoji: "🥪" },
  { id: "home", emoji: "🏠" },
  { id: "supper", emoji: "🍝" },
  { id: "sleep", emoji: "🛌" },
] as const;

export type TimeWord = "before" | "after" | "now" | "later";

/** One sentence: an `order` one compares `a` with `b`; a `when` one places `a` against the camel's now. */
export interface TwLine {
  kind: "order" | "when";
  a: number;
  b?: number;
  word: TimeWord;
}

export interface TwRound {
  /** Indices into TW_DAY, in day order: the pictures on the sand path (empty on tier 3). */
  path: number[];
  now: number;
  lines: TwLine[];
}

/**
 * Tier 1: a path of 4 moments, two sentences (one before/after, one now/later). Tier 2: 5 moments, three sentences
 * (two before/after). Tier 3: no path, four sentences (two of each), so the child keeps the day in their head.
 */
export function timeRound(rng: Rng, tier: number): TwRound {
  // Drawn first: whether the first now/later sentence is about the camel's moment or about one further on.
  // Parity of 0..9 rather than a half split: a half split gave seeds 1 and 2 (the first rounds shown) the same word.
  const opensNow = ri(rng, 0, 9) % 2 === 0;
  const size = byTier(tier, 4, 5, TW_DAY.length);
  const path = shuffle(rng, TW_DAY.map((_, i) => i))
    .slice(0, size)
    .sort((x, y) => x - y);
  // The camel is never on the last moment, so something is always still to come.
  const now = path[ri(rng, 0, size - 2)]!;

  const lines: TwLine[] = [];
  const used = new Set<string>();
  const orders = byTier(tier, 1, 2, 2);
  while (lines.length < orders) {
    const [x, y] = shuffle(rng, path).slice(0, 2) as [number, number];
    const key = `${Math.min(x, y)}-${Math.max(x, y)}`;
    if (used.has(key)) continue;
    used.add(key);
    lines.push({ kind: "order", a: x, b: y, word: x < y ? "before" : "after" });
  }

  const later = shuffle(rng, path.filter((i) => i > now));
  const whens = byTier(tier, 1, 1, 2);
  let saidNow = false;
  for (let k = 0; k < whens; k++) {
    // At most one sentence is about the camel's own moment; the others look ahead.
    const isNow: boolean = !saidNow && ((k === 0 ? opensNow : pick(rng, [true, false])) || later.length === 0);
    const at = isNow ? now : later.pop()!;
    saidNow = saidNow || isNow;
    lines.push({ kind: "when", a: at, word: isNow ? "now" : "later" });
  }

  return { path: tier >= 3 ? [] : path, now, lines: shuffle(rng, lines) };
}

const WORDS: Record<TwLine["kind"], TimeWord[]> = { order: ["before", "after"], when: ["now", "later"] };

/** The reason a wrong set of words deserves. */
function slip(given: TimeWord[], lines: TwLine[]): string {
  const bad = (kind: TwLine["kind"]) => lines.map((l, i) => ({ l, g: given[i]! })).filter(({ l, g }) => l.kind === kind && g !== l.word);
  const order = bad("order");
  const when = bad("when");
  if (order.length > 0 && when.length > 0) return "twBoth";
  if (order.length > 0) return order.length === lines.filter((l) => l.kind === "order").length ? "twSwap" : "twOrder";
  const isNow = when.some(({ l }) => l.word === "now");
  const notYet = when.some(({ l }) => l.word === "later");
  return isNow && notYet ? "twWhen" : isNow ? "twIsNow" : "twNotYet";
}

export function timeWords(rng: Rng, l: Level): Ask {
  const round = timeRound(rng, l.tier);
  const moment = (i: number) => ({ emoji: TW_DAY[i]!.emoji, name: `§tw.ev.${TW_DAY[i]!.id}` });
  const correct = round.lines.map((x) => x.word).join(",");
  let all: TimeWord[][] = [[]];
  for (const line of round.lines) all = all.flatMap((a) => WORDS[line.kind].map((w) => [...a, w]));

  return {
    game: "timewords",
    payload: {
      path: round.path.map((i) => ({ ...moment(i), now: i === round.now })),
      now: moment(round.now),
      lines: round.lines.map((x) => ({
        kind: x.kind,
        a: { emoji: TW_DAY[x.a]!.emoji, name: `§tw.ev.${TW_DAY[x.a]!.id}` },
        ...(x.b !== undefined && { b: moment(x.b) }),
        // "Today" keeps an order sentence inside one day: bedtime also comes before the next waking up.
        lead: x.kind === "order" ? `§tw.today §tw.ev.${TW_DAY[x.a]!.id} §tw.comes` : `§tw.sub.${TW_DAY[x.a]!.id}§tw.is`,
        tail: x.b !== undefined ? `§tw.ev.${TW_DAY[x.b]!.id}.` : ".",
      })),
      words: {
        lang: "§lang",
        before: "§tw.before",
        after: "§tw.after",
        now: "§tw.now",
        later: "§tw.later",
        bank: "§tw.bank",
        gap: "§tw.gap",
        hear: "§tw.hear",
        blank: "§tw.blank",
        path: "§tw.path",
        camel: "§tw.camel",
      },
    },
    correctId: correct,
    options: opts(all.map((a) => a.join(","))),
    prompt: round.path.length > 0 ? "twPath" : "twMemory",
    vars: {},
    title: "camelWords",
    misconception: Object.fromEntries(all.filter((a) => a.join(",") !== correct).map((a) => [a.join(","), slip(a, round.lines)])),
  };
}
