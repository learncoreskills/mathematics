import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Pick the Key (Balance Bay): a locked chest or door shows a number sentence with a hidden number. The child builds the sum
// that finds it (a number, a key + − × ÷, the other number) and types what it makes. The answer is that whole sum, `15+7=22`.
// Every tier asks all six places the number can hide. Tier 1: small numbers and a part-whole picture. Tier 2: bigger numbers,
// the picture only on request. Tier 3: up to 100 with exchanges, tables up to 10, no picture, and the sentence may be turned round.

export type KeyForm = "x+b" | "a+x" | "x-b" | "a-x" | "a*x" | "x*b";
export const KEY_FORMS: readonly KeyForm[] = ["x+b", "a+x", "x-b", "a-x", "a*x", "x*b"];
export type KeyOp = "+" | "-" | "*" | "/";
const OPS: readonly KeyOp[] = ["+", "-", "*", "/"];
export const KEY_SIGN: Record<KeyOp, string> = { "+": "+", "-": "−", "*": "×", "/": "÷" };

interface Lock {
  form: KeyForm;
  /** The left side and the result, with `?` for the hidden number. */
  left: string[];
  result: string;
  knowns: [number, number];
  hidden: number;
  /** The sums that find the hidden number: `+` works both ways round, the others one way. */
  sums: [number, KeyOp, number][];
  bar: { whole: string; parts: string[] };
}

/** Two different parts of one whole, both at least 2; at the top tier the ones make an exchange. */
function parts(rng: Rng, tier: number): [number, number] {
  const [lo, hi] = byTier<[number, number]>(tier, [8, 20], [23, 60], [41, 100]);
  for (;;) {
    const whole = ri(rng, lo, hi);
    const p = ri(rng, tier <= 1 ? 2 : tier === 2 ? 5 : 13, whole - (tier <= 1 ? 2 : 5));
    const q = whole - p;
    if (p === q) continue;
    if (tier >= 3 && (p % 10) + (q % 10) < 10) continue;
    return [p, q];
  }
}

/** A number of groups and the size of a group, different from each other. */
function factors(rng: Rng, tier: number): [number, number] {
  for (;;) {
    const known = ri(rng, tier >= 3 ? 3 : 2, byTier(tier, 5, 5, 10));
    const hidden = ri(rng, tier >= 3 ? 3 : 2, byTier(tier, 5, 10, 10));
    if (known === hidden || (tier <= 1 && known * hidden > 20)) continue;
    return [known, hidden];
  }
}

function lockFor(rng: Rng, form: KeyForm, tier: number): Lock {
  if (form === "a*x" || form === "x*b") {
    const [k, h] = factors(rng, tier);
    const c = k * h;
    return {
      form,
      left: form === "a*x" ? [String(k), "×", "?"] : ["?", "×", String(k)],
      result: String(c),
      knowns: [k, c],
      hidden: h,
      sums: [[c, "/", k]],
      bar: { whole: String(c), parts: Array.from({ length: k }, () => "?") },
    };
  }
  const [p, q] = parts(rng, tier);
  const whole = p + q;
  if (form === "x-b") return { form, left: ["?", "−", String(p)], result: String(q), knowns: [p, q], hidden: whole, sums: [[q, "+", p], [p, "+", q]], bar: { whole: "?", parts: [String(p), String(q)] } };
  if (form === "a-x") return { form, left: [String(whole), "−", "?"], result: String(q), knowns: [whole, q], hidden: p, sums: [[whole, "-", q]], bar: { whole: String(whole), parts: ["?", String(q)] } };
  return {
    form,
    left: form === "x+b" ? ["?", "+", String(p)] : [String(p), "+", "?"],
    result: String(whole),
    knowns: [p, whole],
    hidden: q,
    sums: [[whole, "-", p]],
    bar: { whole: String(whole), parts: form === "x+b" ? ["?", String(p)] : [String(p), "?"] },
  };
}

const apply = (u: number, op: KeyOp, v: number): number => (op === "+" ? u + v : op === "-" ? u - v : op === "*" ? u * v : u / v);

/** Which mistake a wrong sum (or a wrong result of a right sum) shows. */
function slipOf(lock: Lock, u: number, op: KeyOp, v: number): string {
  if (lock.sums.some(([a, o, b]) => a === u && o === op && b === v)) return "calc";
  const need = lock.sums[0]![1];
  if (need === "/") return op === "+" || op === "-" ? "not-groups" : op === "*" ? "kept-sign" : "turned";
  if (op === "*" || op === "/") return "times-sign";
  if (op === need) return "turned";
  return lock.form === "a-x" ? "added-instead" : "kept-sign";
}

/**
 * The six places in a different order per tier. The draw is uniform, so every tier asks all six equally often; the order
 * makes the first seeds (the same draw at every tier) land on different places: a hidden start, a hidden addend, a hidden
 * taken-away number and a hidden factor all show up in the first rounds.
 */
const TIER_FORMS: readonly (readonly KeyForm[])[] = [
  ["x+b", "a*x", "x*b", "x-b", "a+x", "a-x"],
  ["x+b", "a+x", "a*x", "a-x", "x-b", "x*b"],
  ["a+x", "x-b", "a-x", "x+b", "x*b", "a*x"],
];

export function keyChest(rng: Rng, l: Level): Ask {
  const form = pick(rng, TIER_FORMS[byTier(l.tier, 0, 1, 2)]!);
  const lock = lockFor(rng, form, l.tier);
  const id = (u: number, op: KeyOp, v: number, n: number): string => `${u}${op}${v}=${n}`;
  const right = lock.sums.map(([u, op, v]) => id(u, op, v, lock.hidden));
  const misconception: Record<string, string> = {};
  const [m, n] = lock.knowns;
  for (const [u, v] of [[m, n], [n, m]] as const) {
    for (const op of OPS) {
      const made = apply(u, op, v);
      // The number the wrong sum makes, or the right hidden number found in the head and typed after the wrong sum.
      const typed = [lock.hidden, ...(Number.isInteger(made) && made >= 0 ? [made] : []), ...(made < 0 ? [-made] : [])];
      if (lock.sums.some(([a, o, b]) => a === u && o === op && b === v)) typed.push(lock.hidden - 1, lock.hidden + 1, lock.hidden + 10);
      for (const t of typed) {
        const key = id(u, op, v, t);
        if (!right.includes(key)) misconception[key] = slipOf(lock, u, op, v);
      }
    }
  }
  const label = (key: string): string => key.replace(/[+\-*/=]/g, (c) => ` ${c === "=" ? "=" : KEY_SIGN[c as KeyOp]} `);
  const turned = l.tier >= 3 && ri(rng, 0, 1) === 1;
  const place = pick(rng, ["chest", "door"] as const);
  return {
    game: "keychest",
    payload: {
      tokens: turned ? [lock.result, "=", ...lock.left] : [...lock.left, "=", lock.result],
      knowns: shuffle(rng, lock.knowns),
      bar: lock.bar,
      bars: byTier(l.tier, "show", "peek", "none"),
      times: lock.sums[0]![1] === "/",
      place,
      prize: pick(rng, ["🐚", "🪙", "⭐", "🐠", "💎"]),
      words: Object.fromEntries(["how", "lock", "sum", "numbers", "number", "keys", "plus", "minus", "times", "divide", "pad", "empty", "show", "hide", "picture"].map((w) => [w, `§k.${w}`])),
    },
    correctId: right[0]!,
    // The other order of a plus sum is accepted by the rule but not listed: every other listed option must be wrong.
    options: [right[0]!, ...Object.keys(misconception)].map((key) => ({ id: key, label: label(key) })),
    prompt: place === "chest" ? "keyChest" : "keyDoor",
    vars: {},
    title: "alg.keys",
    rule: { kind: "anyOf", ids: right },
    misconception,
  };
}
