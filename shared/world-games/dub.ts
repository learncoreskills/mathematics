import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Twin Show (translate a pattern, Drumbeat Dell): dancers make a pattern of moves. The child builds its twin with
// something else (lights, instruments or singers), one picture under each move. The child chooses the code, so any
// code is right when the same move always gets the same picture and a different move gets a different one.
// Tier 1: AB, 6 spots. Tier 2: AAB, ABB or ABC, 6 spots. Tier 3: longer parts, and one picture is already placed
// in the middle, so the child must work the code out from it. One spare picture is always on offer.

export interface DubRule {
  /** The dance, one letter per move ("ABBABB"). */
  source: string;
  /** The pictures the child may place. */
  pieces: string[];
  /** The pictures already in place, "" where the child chooses. */
  given: string[];
}

/** "split": one move got two pictures. "merge": two moves got one picture. */
export type DubVerdict = "ok" | "split" | "merge";

/** Judges a twin row (ids joined by "."). */
export function judgeDub(rule: DubRule, answer: string): DubVerdict {
  const row = answer.split(".");
  const code = new Map<string, string>();
  if (row.length !== rule.source.length || row.some((x) => !rule.pieces.includes(x))) return "split";
  for (let i = 0; i < row.length; i++) {
    const move = rule.source[i]!;
    const fixed = rule.given[i];
    if ((fixed !== undefined && fixed !== "" && fixed !== row[i]) || (code.get(move) ?? row[i]) !== row[i]) return "split";
    code.set(move, row[i]!);
  }
  return new Set(code.values()).size < code.size ? "merge" : "ok";
}

type Thing = [id: string, emoji: string];
const MOVES: Thing[] = [["clap", "👏"], ["stomp", "🦶"], ["wave", "👋"], ["jump", "🤸"]];
const SHOWS: Thing[][] = [
  [["red", "🔴"], ["blue", "🔵"], ["yellow", "🟡"], ["green", "🟢"]],
  [["drum", "🥁"], ["bell", "🔔"], ["horn", "🎺"], ["guitar", "🎸"]],
  [["frog", "🐸"], ["cat", "🐱"], ["bear", "🐻"], ["fox", "🦊"]],
];

export function twinShow(rng: Rng, l: Level): Ask {
  const unit = pick(rng, byTier(l.tier, ["AB"], ["AAB", "ABB", "ABC"], ["AAB", "ABB", "ABC", "AABB", "ABBC", "ABAC"]));
  const spots = Math.max(6, unit.length * 2);
  const source = Array.from({ length: spots }, (_, i) => unit[i % unit.length]!).join("");
  const kinds = new Set(unit).size;
  const moves = shuffle(rng, MOVES);
  const offered = shuffle(rng, pick(rng, SHOWS)).slice(0, kinds + 1);
  const code = shuffle(rng, offered);
  const row = [...source].map((c) => code["ABC".indexOf(c)]![0]);
  // Never the first spot, so the clue has to be carried back as well as forward.
  const clue = l.tier >= 3 ? 1 + Math.floor(rng() * (spots - 1)) : -1;
  const rule: DubRule = { source, pieces: offered.map(([id]) => id), given: row.map((id, i) => (i === clue ? id : "")) };
  const correctId = row.join(".");
  const emoji = new Map(offered);
  const thing = ([id, e]: Thing) => ({ id, emoji: e, name: `§dub.${id}` });

  return {
    game: "dub",
    payload: {
      dance: [...source].map((c) => thing(moves["ABC".indexOf(c)]!)),
      pictures: offered.map(thing),
      check: rule,
      words: {
        twin: "§dub.twin",
        add: "§dub.add",
        move: "§dub.move",
        empty: "§dub.empty",
        stays: "§dub.stays",
      },
    },
    correctId,
    options: [
      { id: correctId, label: row.map((id) => emoji.get(id)!).join("") },
      { id: "split", label: "§dub.o.split" },
      { id: "merge", label: "§dub.o.merge" },
    ],
    prompt: clue < 0 ? "dub" : "dubClue",
    vars: {},
    title: "alg.dub",
    rule: { kind: "twin", ...rule },
    misconception: { split: "split", merge: "merge" },
  };
}
