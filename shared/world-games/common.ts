import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { WorldGameKind } from "../scenes/world/types.js";

export interface Opt {
  id: string;
  label: string;
}

/** How a typed or built answer is judged when it is not a plain string match. */
export type Rule =
  | { kind: "num" }
  | { kind: "tray"; target: number; /** Exact number of pieces the shortest answer uses. */ fewest?: number }
  | { kind: "between"; lo: number; hi: number }
  | { kind: "all"; of: string[] }
  | { kind: "anyOf"; ids: string[] }
  | { kind: "own"; pieces: string[]; rounds: number[]; spots: number }
  | { kind: "newShape"; pieces: string[]; longest: number; wall: string[] }
  | { kind: "twin"; source: string; pieces: string[]; given: string[] };

/** What a family rolls: the game's numbers, the right answer and the words around them. */
export interface Ask {
  game: WorldGameKind;
  /** The game's own fields (everything in the scene except type, skin and ui). */
  payload: Record<string, unknown>;
  correctId: string;
  options: Opt[];
  /** Prompt template key; `$name` variables are strings keys translated at present time. */
  prompt: string;
  vars: Record<string, string | number>;
  rule?: Rule;
  /** Optional: the game title key after `ui.title.` (`alg.missing`), when the default for the game kind does not fit the task. */
  title?: string;
  /** Optional (093): wrong option id -> misconception tag (`forgot-carry`); powers targeted feedback and simulator confusion profiles. */
  misconception?: Record<string, string>;
}

/** Difficulty by continent (0 = K ... 6 = G6) and tier (1-3). */
export interface Level {
  lv: number;
  tier: number;
}

export const pick = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;
export const ri = (rng: Rng, lo: number, hi: number): number => randInt(rng, lo, hi);
export const byTier = <T>(tier: number, easy: T, mid: T, hard: T): T => (tier <= 1 ? easy : tier === 2 ? mid : hard);

/** Rounds away float noise so `0.1 + 0.2` prints as `0.3`. */
export const clean = (n: number): number => Math.round(n * 1e6) / 1e6;

/** A number with at most `places` decimals, as plain text. */
export const fixed = (n: number, places: number): string => clean(n).toFixed(places);

export const opts = (labels: string[]): Opt[] => labels.map((l) => ({ id: l, label: l }));

/**
 * `count` distinct wrong answers close to `correct`: first the `near` candidates that pass `ok`, then random
 * neighbours within `spread`, then a deterministic walk so it can never loop.
 */
export function wrongNumbers(rng: Rng, correct: number, near: number[], count: number, spread: number, ok: (n: number) => boolean = () => true, places = 0): number[] {
  const out: number[] = [];
  const add = (n: number): void => {
    const v = clean(n);
    if (v !== correct && ok(v) && !out.includes(v)) out.push(v);
  };
  for (const n of shuffle(rng, near)) if (out.length < count) add(n);
  for (let tries = 0; tries < 40 && out.length < count; tries++) add(correct + ri(rng, -spread, spread) * (places > 0 ? 10 ** -places : 1));
  for (let k = 1; out.length < count; k++) {
    add(correct + k * (places > 0 ? 10 ** -places : 1));
    if (out.length < count) add(correct - k * (places > 0 ? 10 ** -places : 1));
    if (k > 200) break;
  }
  return out.slice(0, count);
}

/** A pick-style question: the right answer among shuffled wrong ones, labels written by `show`. */
export function pickAsk(rng: Rng, correct: number | string, wrong: (number | string)[], prompt: string, vars: Ask["vars"], picture?: unknown, show: (v: number | string) => string = String): Ask {
  const labels = shuffle(rng, [correct, ...wrong].map(show));
  return {
    game: "pick",
    payload: { options: opts(labels), ...(picture !== undefined && { picture }) },
    correctId: show(correct),
    options: opts(labels),
    prompt,
    vars,
  };
}

/** A typed-answer question: the keypad, with decoy options so the question still has choices to list. */
export function keypadAsk(
  rng: Rng,
  correct: number,
  prompt: string,
  vars: Ask["vars"],
  expr: string,
  config: { prefix?: string; suffix?: string; neg?: boolean; dot?: boolean; maxLen?: number; spread?: number; places?: number } = {},
): Ask {
  const places = config.places ?? 0;
  const wrong = wrongNumbers(rng, correct, [], 3, config.spread ?? 4, (n) => config.neg === true || n >= 0, places);
  const show = (n: number): string => (places > 0 ? fixed(n, places) : String(clean(n)));
  return {
    game: "keypad",
    payload: { expr, ...(config.prefix !== undefined && { prefix: config.prefix }), ...(config.suffix !== undefined && { suffix: config.suffix }), allowNeg: config.neg === true, allowDot: config.dot === true || places > 0, maxLen: config.maxLen ?? 9 },
    correctId: show(correct),
    options: opts(shuffle(rng, [correct, ...wrong].map(show))),
    prompt,
    vars,
    rule: { kind: "num" },
  };
}

/**
 * Tags wrong answers with a misconception. Each `[value, tag]` whose value differs from the right answer is
 * offered as a decoy (replacing an untagged one when the options are full), so a child who falls for it is
 * recognisable. Backward compatible: asks without tags are unchanged.
 */
export function tagWrong(ask: Ask, tags: [value: string | number, tag: string][]): Ask {
  const ids = ask.options.map((o) => o.id);
  const tagged: Record<string, string> = { ...ask.misconception };
  let options = [...ask.options];
  for (const [raw, tag] of tags) {
    const value = String(raw);
    if (value === ask.correctId || value.includes("NaN")) continue;
    if (!ids.includes(value)) {
      const victim = options.findIndex((o) => o.id !== ask.correctId && tagged[o.id] === undefined);
      if (victim < 0) continue;
      options = options.map((o, i) => (i === victim ? { id: value, label: value } : o));
      ids[victim] = value;
    }
    tagged[value] = tag;
  }
  if (Object.keys(tagged).length === 0) return ask;
  const payloadOptions = ask.game === "pick" ? { payload: { ...ask.payload, options } } : {};
  return { ...ask, options, ...payloadOptions, misconception: tagged };
}

/** A number as the keypad types it: ASCII minus. */
export const signed = (n: number): string => (n < 0 ? `-${Math.abs(n)}` : String(n));
/** A number as the child reads it: a real minus sign. */
export const minus = (n: number): string => (n < 0 ? `−${Math.abs(n)}` : String(n));

/** Distinct options from labels, order kept. */
export const uniqOpts = (labels: string[]): Opt[] => opts([...new Set(labels)]);

/** A catch round: the right ones are caught, rule "all". */
export function catchRound(rng: Rng, target: string, items: Opt[], good: string[], prompt: string, vars: Ask["vars"] = {}): Ask {
  const ids = items.map((i) => i.id).sort();
  const caught = [...good].sort();
  return {
    game: "catch",
    payload: { target, items: shuffle(rng, items) },
    correctId: caught.join(","),
    options: uniqOpts([caught.join(","), ids.join(","), caught.slice(0, -1).join(",") || ids[0]!]),
    prompt,
    vars,
    rule: { kind: "all", of: caught },
  };
}

/** A sort round: every item goes in a bin; `binOf` says which. */
export function sortRound(items: Opt[], bins: { id: string; label: string; icon?: string }[], binOf: (id: string) => string, prompt: string, vars: Ask["vars"] = {}): Ask {
  const answer = items.map((i) => `${i.id}=${binOf(i.id)}`).join(",");
  return {
    game: "sort",
    payload: { items, bins },
    correctId: answer,
    options: uniqOpts([answer, items.map((i) => `${i.id}=${bins[0]!.id}`).join(","), items.map((i) => `${i.id}=${bins[bins.length - 1]!.id}`).join(",")]),
    prompt,
    vars,
  };
}
