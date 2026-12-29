import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Fib Finder (true or false equations, Balance Bay): a puppet says four number sentences and exactly one is false.
// The child taps the false one, one of its numbers pops out, and the child gives the number that makes it true.
// Tier 1: numbers to 10, one operation (and "7 = 7"), with counting dots. Tier 2: to 20, two sentences have a sum on
// both sides. Tier 3: to 20, every sentence has an operation on both sides.

export type FibForm = "add" | "addFirst" | "sub" | "subFirst" | "same" | "addAdd" | "addSub" | "subAdd" | "subSub";

export interface FibCard {
  id: string;
  /** The sentence as shown, one token per number or sign. */
  tokens: string[];
  /** Which token pops out when the child picks this sentence. */
  fix: number;
}

const PUPPETS = [
  { emoji: "🦜", name: "§fib.parrot" },
  { emoji: "🐵", name: "§fib.monkey" },
];

/** A true sentence of the given form, as tokens, with every number from 1 to `max`. */
function truth(rng: Rng, form: FibForm, max: number): string[] {
  const low = max > 10 ? 2 : 1;
  const floor = max > 10 ? 7 : 3;
  const sum = (): [number, number, number] => {
    const total = ri(rng, floor, max);
    const a = ri(rng, low, total - low);
    return [a, total - a, total];
  };
  const diff = (d: number): [number, number] => {
    const b = ri(rng, 1, max - d);
    return [d + b, b];
  };
  const s = String;
  switch (form) {
    case "add": { const [a, b, c] = sum(); return [s(a), "+", s(b), "=", s(c)]; }
    case "addFirst": { const [a, b, c] = sum(); return [s(c), "=", s(a), "+", s(b)]; }
    case "sub": { const [a, b, c] = sum(); return [s(c), "−", s(a), "=", s(b)]; }
    case "subFirst": { const [a, b, c] = sum(); return [s(b), "=", s(c), "−", s(a)]; }
    case "same": { const n = ri(rng, 2, max); return [s(n), "=", s(n)]; }
    case "addAdd": {
      const [a, b, total] = sum();
      // Never the same two numbers again: that would be true at a glance.
      const c = pick(rng, Array.from({ length: total - 1 }, (_, i) => i + 1).filter((n) => n !== a && n !== b));
      return [s(a), "+", s(b), "=", s(c), "+", s(total - c)];
    }
    case "addSub": {
      const total = ri(rng, floor, max - 2);
      const a = ri(rng, low, total - low);
      const [c, d] = diff(total);
      return [s(a), "+", s(total - a), "=", s(c), "−", s(d)];
    }
    case "subAdd": {
      const total = ri(rng, floor, max - 2);
      const c = ri(rng, low, total - low);
      const d = total - c;
      const [a, b] = diff(total);
      return [s(a), "−", s(b), "=", s(c), "+", s(d)];
    }
    case "subSub": {
      const d = ri(rng, 2, max - 4);
      const [a, b] = diff(d);
      const others = Array.from({ length: max - d }, (_, i) => i + 1).filter((n) => n !== b);
      const e = pick(rng, others);
      return [s(a), "−", s(b), "=", s(d + e), "−", s(e)];
    }
  }
}

const numberSpots = (tokens: string[]): number[] => tokens.flatMap((t, i) => (/^\d+$/.test(t) ? [i] : []));

/** The value of one side, e.g. ["12", "−", "4"]. */
export function sideValue(tokens: string[]): number {
  return tokens.length === 1 ? Number(tokens[0]) : Number(tokens[0]) + (tokens[1] === "−" ? -1 : 1) * Number(tokens[2]);
}

export function holds(tokens: string[]): boolean {
  const eq = tokens.indexOf("=");
  return sideValue(tokens.slice(0, eq)) === sideValue(tokens.slice(eq + 1));
}

interface Fib {
  tokens: string[];
  fix: number;
  /** The number that makes it true. */
  answer: number;
}

/** Turns a true sentence into a false one by changing one of its numbers. Neither side ever goes past `max`. */
function spoil(rng: Rng, form: FibForm, tier: number, max: number): Fib {
  // The classic slip, "the answer comes next": 10 + 5 = 15 + 4. Decided once, so retries do not make it rarer.
  const trap = form === "addAdd" && tier === 2 && ri(rng, 0, 1) === 0;
  for (;;) {
    const tokens = truth(rng, form, max);
    const eq = tokens.indexOf("=");
    let fix = pick(rng, numberSpots(tokens));
    let wrong = Number(tokens[fix]) + pick(rng, tier >= 3 ? [-1, 1] : [-2, -1, 1, 2]);
    if (trap) {
      // The first number after "=" is always less than the total, so putting the total there is always false.
      fix = eq + 1;
      wrong = sideValue(tokens.slice(0, eq));
    }
    if (wrong < 1 || wrong > max) continue;
    const said = tokens.map((t, i) => (i === fix ? String(wrong) : t));
    // A take-away must stay possible: never "3 − 4".
    if (said.some((t, i) => t === "−" && Number(said[i - 1]) < Number(said[i + 1]))) continue;
    // The false sentence is worked out too, so its sides stay in the range: never "10 + 5 = 15 + 8".
    if (sideValue(said.slice(0, eq)) > max || sideValue(said.slice(eq + 1)) > max) continue;
    return { tokens: said, fix, answer: Number(tokens[fix]) };
  }
}

/** The four forms of a round: each tier mixes the places the = sign can be. */
function formsFor(rng: Rng, tier: number): FibForm[] {
  if (tier <= 1) {
    const first = pick<FibForm>(rng, ["addFirst", "subFirst"]);
    const rest = shuffle(rng, (["add", "addFirst", "sub", "subFirst", "same"] as FibForm[]).filter((f) => f !== first));
    return shuffle(rng, [first, ...rest.slice(0, 3)]);
  }
  if (tier === 2) {
    const single = pick<FibForm>(rng, ["add", "sub"]);
    const flipped = pick<FibForm>(rng, ["addFirst", "subFirst"]);
    return shuffle(rng, ["addAdd", "addAdd", single, flipped] as FibForm[]);
  }
  return shuffle(rng, ["addAdd", "addSub", "subAdd", "subSub"] as FibForm[]);
}

/** Why a wrong number is wrong, for the sentence the child is fixing. */
function slip(fib: Fib, value: number): string {
  if (value === Number(fib.tokens[fib.fix])) return "kept";
  const eq = fib.tokens.indexOf("=");
  const [own, other] = fib.fix < eq ? [fib.tokens.slice(0, eq), fib.tokens.slice(eq + 1)] : [fib.tokens.slice(eq + 1), fib.tokens.slice(0, eq)];
  if (own.length > 1 && value === sideValue(other)) return "other-side";
  return Math.abs(value - fib.answer) === 1 ? "one-off" : "uneven";
}

export function fibFinder(rng: Rng, l: Level): Ask {
  const tier = l.tier;
  const max = tier <= 1 ? 10 : 20;
  const forms = formsFor(rng, tier);
  const fibAt = ri(rng, 0, 3);
  const fib = spoil(rng, forms[fibAt]!, tier, max);
  const seen = new Set([fib.tokens.join(" ")]);
  const cards: FibCard[] = forms.map((form, i) => {
    if (i === fibAt) return { id: String(i), tokens: fib.tokens, fix: fib.fix };
    let tokens = truth(rng, form, max);
    while (seen.has(tokens.join(" "))) tokens = truth(rng, form, max);
    seen.add(tokens.join(" "));
    return { id: String(i), tokens, fix: pick(rng, numberSpots(tokens)) };
  });

  const correctId = `${fibAt}:${fib.answer}`;
  const options: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  for (let i = 0; i < cards.length; i++) {
    for (let n = 0; n <= max; n++) {
      const id = `${i}:${n}`;
      options.push({ id, label: `${i + 1} → ${n}` });
      if (id !== correctId) misconception[id] = i !== fibAt ? "true-one" : slip(fib, n);
    }
  }

  const puppet = pick(rng, PUPPETS);
  return {
    game: "fib",
    payload: {
      puppet: puppet.emoji,
      cards,
      max,
      dots: tier <= 1,
      words: { card: "§fib.card", cards: "§fib.cards", number: "§fib.number", numbers: "§fib.numbers", how: "§fib.how" },
    },
    correctId,
    options,
    prompt: "fib",
    vars: { $who: puppet.name.slice(1) },
    title: "alg.fib",
    misconception,
  };
}
