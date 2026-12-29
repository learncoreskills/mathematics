import { pick, byTier, type Ask, type Level } from "./common.js";
import type { Rng } from "@learncoreskills/activity-kit";

// Finish the Sentence (Metrovia harbour): a two-pan balance holds two things, and the child builds the sentence that the
// balance shows ("the apple is heavier than the pear", "... lighter than ...", "... balances ...") from word cards.
// Tier 1: the sentence already starts with one of the things; the things are drawn the same size.
// Tier 2: it still starts with one of the things, and size misleads (the heavy thing is usually drawn small).
// Tier 3: the same balance said two ways, each sentence starting with a different thing.

export const BALANCE_WORDS = ["h", "l", "e"] as const;
export type BalanceWord = (typeof BALANCE_WORDS)[number];
export type Tilt = "left" | "right" | "level";

/** Both things of one question share a French gender, so each word card reads right with either of them. */
export const BALANCE_THINGS = {
  m: { fish: "🐟", crab: "🦀", ball: "⚽", lemon: "🍋", shell: "🐚", teddy: "🧸" },
  f: { apple: "🍎", pear: "🍐", bell: "🔔", key: "🔑", cup: "☕", orange: "🍊" },
} as const;

export interface BalanceThing {
  id: string;
  emoji: string;
  name: string;
  /** The name as it opens a sentence, with its capital letter. */
  start: string;
  size: "small" | "mid" | "big";
}

/** What one built sentence says wrong about the balance, or null when it is true. `left` is the thing in the left pan. */
export function sentenceSlip(sentence: string, left: string, tilt: Tilt): "tilt" | "level" | "swap" | null {
  const [subject, word] = sentence.split(".");
  if (tilt === "level") return word === "e" ? null : "tilt";
  if (word === "e") return "level";
  const heavy = (subject === left) === (tilt === "left");
  return heavy === (word === "h") ? null : "swap";
}

export function balanceSay(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  // Tier 3 reads the same draws the other way round, so one seed never repeats its tier 2 balance.
  const gender = pick<"m" | "f">(rng, tier === 3 ? ["f", "m"] : ["m", "f"]);
  const pool: Record<string, string> = BALANCE_THINGS[gender];
  const keys = Object.keys(pool);
  const first = pick(rng, keys);
  const second = pick(rng, keys.filter((k) => k !== first));
  const tilts: Tilt[] =
    tier === 1 ? ["left", "right", "left", "right", "level", "level"] : tier === 2 ? ["left", "right", "left", "right", "level"] : ["right", "left", "right", "left", "level"];
  const tilt = pick(rng, tilts);
  // Which pan holds the big drawing: from tier 2 on it is usually the light one.
  const heavyIndex = tilt === "right" ? 1 : 0;
  const heavySmall = pick(rng, [false, true, true]);
  const bigIndex = tilt === "level" ? pick(rng, [0, 1]) : heavySmall ? 1 - heavyIndex : heavyIndex;
  const things: BalanceThing[] = [first, second].map((id, i) => ({
    id,
    emoji: pool[id] ?? "",
    name: `§bs.t.${id}`,
    start: `§bs.s.${id}`,
    size: tier === 1 ? "mid" : i === bigIndex ? "big" : "small",
  }));

  const sentences = [
    [first, second],
    [second, first],
  ].flatMap(([a, b]) => BALANCE_WORDS.map((w) => `${a ?? ""}.${w}.${b ?? ""}`));
  const truths = sentences.filter((s) => sentenceSlip(s, first, tilt) === null);

  const pinned = tier === 3 ? null : pick(rng, [first, second]);
  const rows = tier === 3 ? 2 : 1;
  const all = tier === 3 ? sentences.flatMap((a) => sentences.map((b) => `${a}+${b}`)) : sentences.filter((s) => pinned === null || s.startsWith(`${pinned}.`));
  const right =
    tier === 3
      ? [`${truths[0] ?? ""}+${truths[1] ?? ""}`, `${truths[1] ?? ""}+${truths[0] ?? ""}`]
      : truths.filter((s) => all.includes(s));
  const correct = pick(rng, right);

  const misconception: Record<string, string> = {};
  for (const id of all) {
    if (right.includes(id)) continue;
    // Two true sentences that are still not right start with the same thing.
    misconception[id] = id.split("+").map((s) => sentenceSlip(s, first, tilt)).find((s) => s !== null) ?? "twice";
  }

  const say = (s: string) => {
    const [a, w, b] = s.split(".");
    return `§bs.s.${a ?? ""} §bs.w.${w ?? ""}.${gender} §bs.t.${b ?? ""}.`;
  };
  const label = (id: string) => id.split("+").map(say).join(" ");

  return {
    game: "balancesay",
    payload: {
      things,
      tilt,
      ...(pinned !== null && { pinned }),
      rows,
      phrases: Object.fromEntries(BALANCE_WORDS.map((w) => [w, `§bs.w.${w}.${gender}`])),
      words: Object.fromEntries(["scale", "left", "right", "down", "up", "same", "cards", "gap", "first", "second"].map((k) => [k, `§bs.${k}`])),
    },
    correctId: correct,
    // Tier 3 accepts either row order but lists only one of them, so every other option is wrong.
    options: all.filter((id) => id === correct || !right.includes(id)).map((id) => ({ id, label: label(id) })),
    prompt: `balancesay.${tier === 1 ? "finish" : tier === 2 ? "build" : "two"}`,
    vars: {},
    title: "mea.balancesay",
    ...(right.length > 1 && { rule: { kind: "anyOf" as const, ids: right } }),
    misconception,
  };
}
