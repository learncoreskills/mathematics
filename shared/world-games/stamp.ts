import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Festival Flag Stamp (create your own pattern, Drumbeat Dell): old flags already hang up, each with its own pattern in
// its own pictures. The child carves a stamp (the repeating part) for a NEW flag: a pattern no old flag has, even
// with other pictures. Many stamps are right, so the answer is judged by its structure.
// Tier 1: 1 old flag, 2 pictures, up to 3 blocks, gaps between the old parts. Tier 2: 2 old flags, up to 4 blocks,
// no gaps. Tier 3: 3 old flags, 3 pictures, up to 4 blocks. No two old flags are of one kind.

export interface StampRule {
  /** The pictures the child may carve. */
  pieces: string[];
  /** The most blocks a stamp holds. */
  longest: number;
  /** The patterns already hung up, as letters ("ABB"). */
  wall: string[];
}

export type StampVerdict = "ok" | "plain" | "twice" | "same" | "join";

/** The pattern of a part, whatever its pictures: the first kind is A, the next new one B, and so on. */
export function shapeOf(part: readonly string[]): string {
  const seen: string[] = [];
  return part
    .map((x) => {
      if (!seen.includes(x)) seen.push(x);
      return "ABCDEFGH"[seen.indexOf(x)]!;
    })
    .join("");
}

/** The smallest part that fills the stamp a whole number of times. */
export function smallestPart(stamp: readonly string[]): string[] {
  for (let p = 1; p < stamp.length; p++) if (stamp.length % p === 0 && stamp.every((x, i) => x === stamp[i % p])) return stamp.slice(0, p);
  return [...stamp];
}

const turn = <T>(items: readonly T[], by: number): T[] => [...items.slice(by), ...items.slice(0, by)];

/** The kind of a repeating part: the same wherever the reading starts and whatever the pictures, so AAB, ABA and ABB are one kind. */
export function kindOf(part: readonly string[]): string {
  return part.map((_, i) => shapeOf(turn(part, i))).sort()[0]!;
}

/** The old flag a part copies, and how many pictures later to start reading the part so that it goes just like that flag. */
export function copiedFlag(wall: readonly string[], part: readonly string[]): { flag: number; start: number } | undefined {
  // A copy from the very first picture is the easiest to see, so it is looked for first.
  for (let start = 0; start < part.length; start++) {
    const flag = wall.indexOf(shapeOf(turn(part, start)));
    if (flag >= 0) return { flag, start };
  }
  return undefined;
}

/** Judges a stamp (ids joined by "."): the first thing that is not right, or "ok". */
export function judgeStamp(rule: StampRule, answer: string): StampVerdict {
  const stamp = answer.split(".");
  if (stamp.length > rule.longest || stamp.some((x) => !rule.pieces.includes(x)) || new Set(stamp).size < 2) return "plain";
  const part = smallestPart(stamp);
  const copy = copiedFlag(rule.wall, part);
  if (copy !== undefined) return copy.start === 0 ? "same" : "join";
  return part.length < stamp.length ? "twice" : "ok";
}

/** Every stamp the rule accepts. */
export function goodStamps(rule: StampRule): string[] {
  let rows: string[][] = [[]];
  const good: string[] = [];
  for (let n = 1; n <= rule.longest; n++) {
    rows = rows.flatMap((row) => rule.pieces.map((p) => [...row, p]));
    good.push(...rows.map((row) => row.join(".")).filter((s) => judgeStamp(rule, s) === "ok"));
  }
  return good;
}

const MUSIC: [id: string, emoji: string][] = [["drum", "🥁"], ["bell", "🔔"], ["horn", "🎺"], ["guitar", "🎸"]];
const OLD: [id: string, emoji: string][][] = [
  [["apple", "🍎"], ["banana", "🍌"], ["grapes", "🍇"]],
  [["frog", "🐸"], ["butterfly", "🦋"], ["ladybug", "🐞"]],
  [["star", "⭐"], ["moon", "🌙"], ["cloud", "☁️"]],
];

export function flagStamp(rng: Rng, l: Level): Ask {
  const music = shuffle(rng, MUSIC).slice(0, byTier(l.tier, 2, 2, 3));
  // Each entry is one kind of pattern, with the ways an old flag may spell it.
  const kinds = byTier(l.tier, [["AB"], ["AAB", "ABB"]], [["AB"], ["AAB", "ABB"], ["AABB"]], [["AB"], ["AAB", "ABB"], ["ABC"], ["AABB"]]);
  const wall = shuffle(rng, kinds)
    .slice(0, byTier(l.tier, 1, 2, 3))
    .map((spellings) => pick(rng, spellings));
  const sets = shuffle(rng, OLD);
  const block = ([id, emoji]: [string, string]) => ({ id, emoji, name: `§stamp.${id}` });
  const flags = wall.map((shape, f) => {
    const pictures = shuffle(rng, sets[f]!);
    const part = [...shape].map((c) => block(pictures["ABC".indexOf(c)]!));
    return Array.from({ length: Math.ceil(6 / part.length) }, () => part);
  });
  const rule: StampRule = { pieces: music.map(([id]) => id), longest: byTier(l.tier, 3, 4, 4), wall };
  const correctId = pick(rng, goodStamps(rule));
  const emoji = new Map(MUSIC);
  const slips: StampVerdict[] = ["plain", "same", "twice", "join"];

  return {
    game: "stamp",
    payload: {
      flags,
      gaps: l.tier <= 1,
      pictures: music.map(block),
      check: rule,
      words: {
        old: "§stamp.old",
        flag: "§stamp.flag",
        mine: "§stamp.mine",
        carve: "§stamp.carve",
        add: "§stamp.add",
        goes: "§stamp.goes",
        empty: "§stamp.empty",
        copy: "§stamp.copy",
        yours: "§stamp.yours",
        later: "§stamp.later",
        circle: "§stamp.circle",
        triangle: "§stamp.triangle",
        square: "§stamp.square",
      },
    },
    correctId,
    options: [{ id: correctId, label: correctId.split(".").map((id) => emoji.get(id)!).join("") }, ...slips.map((s) => ({ id: s, label: `§stamp.o.${s}` }))],
    prompt: "stamp",
    vars: {},
    title: "alg.stamp",
    rule: { kind: "newShape", ...rule },
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
