import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import { add, distractors, lcm, mixedText, mul, div, rat, sub, text, type Rat } from "./rational.js";

/** One written-out fraction sum, product, conversion ... with its single right answer. */
export interface Arith {
  /** The recipe on the oven door; tokens split by spaces, fractions as `n/d`. */
  expr: string;
  /** Prompt template key (see strings.ts). */
  prompt: string;
  /** Right answer as a number: a fraction (`Rat`) or a whole number. */
  answer: Rat;
  /** How the oven dials it: fraction, mixed number or whole number. */
  mode: "frac" | "mixed" | "whole";
  /** The prompt asks for lowest terms. */
  simplest: boolean;
}

export type ArithKind =
  | "addSame" | "subSame" | "addRelated" | "subRelated" | "addUnlike" | "subUnlike" | "addMixed" | "subMixed"
  | "complement" | "decompose" | "multWhole" | "multFrac" | "divUnit" | "wholeDivUnit" | "fracDivUnit" | "ofQty"
  | "simplify" | "toMixed" | "toImproper" | "commonDen" | "equivTop" | "tenthsToHundredths" | "wholesSlices"
  | "findWhole" | "complex" | "rate" | "divAsFrac";

const pick = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;
const tx = (r: Rat): string => `${r.n}/${r.d}`;

/** Denominators by how far up the land the child is (0 = K ... 6 = G6) and the tier (1-3). */
export function denPool(lv: number, tier: number): number[] {
  const pools: number[][][] = [
    [[2], [2, 4], [2, 3, 4]],
    [[2, 4], [2, 3, 4], [2, 3, 4, 5]],
    [[2, 3, 4], [2, 3, 4, 6, 8], [2, 3, 4, 5, 6, 8, 10]],
    [[2, 3, 4, 5, 6, 8], [2, 3, 4, 5, 6, 8, 10], [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]],
  ];
  const row = pools[Math.min(lv, 3)]![Math.min(tier, 3) - 1]!;
  return lv >= 4 ? (tier === 1 ? [2, 3, 4, 5, 6, 8] : tier === 2 ? [2, 3, 4, 5, 6, 8, 10, 12] : [3, 4, 5, 6, 7, 8, 9, 10, 12]) : row;
}

function unlikePair(rng: Rng, tier: number): [number, number] {
  const sets: [number, number][] = [[2, 3], [2, 5], [3, 4], [3, 5], [2, 7], [4, 5], [3, 7], [5, 6]];
  const easy = sets.slice(0, 4);
  return pick(rng, tier === 1 ? easy : sets);
}

export const ARITH: Record<ArithKind, (rng: Rng, lv: number, tier: number) => Arith> = {
  addSame(rng, lv, tier) {
    const d = pick(rng, denPool(lv, tier).filter((x) => x >= 3));
    const a = randInt(rng, 1, d - 2);
    const b = randInt(rng, 1, d - 1 - a);
    return { expr: `${a}/${d} + ${b}/${d}`, prompt: "eval", answer: { n: a + b, d }, mode: "frac", simplest: false };
  },
  subSame(rng, lv, tier) {
    const d = pick(rng, denPool(lv, tier).filter((x) => x >= 3));
    const a = randInt(rng, 2, d - 1);
    const b = randInt(rng, 1, a - 1);
    return { expr: `${a}/${d} − ${b}/${d}`, prompt: "eval", answer: { n: a - b, d }, mode: "frac", simplest: false };
  },
  addRelated(rng) {
    const [d, k] = pick(rng, [[2, 2], [3, 2], [4, 2], [2, 3], [5, 2], [3, 3]] as [number, number][]);
    const a = rat(1, d);
    const b = rat(randInt(rng, 1, d * k - 1), d * k);
    const ans = add(a, b);
    return { expr: `${tx(a)} + ${tx(b)}`, prompt: "evalSimplest", answer: ans, mode: "frac", simplest: true };
  },
  subRelated(rng) {
    const [d, k] = pick(rng, [[2, 2], [3, 2], [4, 2], [2, 3], [5, 2]] as [number, number][]);
    const a = { n: randInt(rng, 1, d - 1) + d, d };
    const b = rat(randInt(rng, 1, d * k - 1), d * k);
    const ans = sub(a, b);
    return ans.n <= 0 ? ARITH.addRelated(rng, 0, 1) : { expr: `${tx(a)} − ${tx(b)}`, prompt: "evalSimplest", answer: ans, mode: "frac", simplest: true };
  },
  addUnlike(rng, _lv, tier) {
    const [p, q] = unlikePair(rng, tier);
    const a = { n: randInt(rng, 1, p - 1), d: p };
    const b = { n: randInt(rng, 1, q - 1), d: q };
    return { expr: `${tx(a)} + ${tx(b)}`, prompt: "evalSimplest", answer: add(a, b), mode: "frac", simplest: true };
  },
  subUnlike(rng, lv, tier) {
    for (let i = 0; i < 40; i++) {
      const [p, q] = unlikePair(rng, tier);
      const a = { n: randInt(rng, 1, p - 1), d: p };
      const b = { n: randInt(rng, 1, q - 1), d: q };
      const r = sub(a, b);
      if (r.n > 0) return { expr: `${tx(a)} − ${tx(b)}`, prompt: "evalSimplest", answer: r, mode: "frac", simplest: true };
    }
    return ARITH.addUnlike(rng, lv, tier);
  },
  addMixed(rng, lv, tier) {
    const d = pick(rng, lv >= 5 ? [2, 3, 4, 5, 6] : [4, 8, 6, 5, 3]);
    const e = lv >= 5 ? pick(rng, [2, 3, 4, 5, 6].filter((x) => x !== d)) : d;
    const a = { w: randInt(rng, 1, 2 + tier), n: randInt(rng, 1, d - 1), d };
    const b = { w: randInt(rng, 1, 2 + tier), n: randInt(rng, 1, e - 1), d: e };
    const ans = add(rat(a.w * a.d + a.n, a.d), rat(b.w * b.d + b.n, b.d));
    return { expr: `${a.w} ${a.n}/${a.d} + ${b.w} ${b.n}/${b.d}`, prompt: "evalMixed", answer: ans, mode: "mixed", simplest: true };
  },
  subMixed(rng, _lv, tier) {
    const d = pick(rng, [2, 3, 4, 5]);
    const w = randInt(rng, 2, 3 + tier);
    const sw = randInt(rng, 1, w - 1);
    const sn = randInt(rng, 1, d - 1);
    const ans = sub({ n: w, d: 1 }, rat(sw * d + sn, d));
    return { expr: `${w} − ${sw} ${sn}/${d}`, prompt: "evalMixed", answer: ans, mode: "mixed", simplest: true };
  },
  complement(rng, lv, tier) {
    const d = pick(rng, denPool(lv, tier).filter((x) => x >= 3));
    const a = randInt(rng, 1, d - 1);
    return { expr: `1 − ${a}/${d}`, prompt: "eval", answer: { n: d - a, d }, mode: "frac", simplest: false };
  },
  decompose(rng, lv, tier) {
    const d = pick(rng, denPool(lv, tier).filter((x) => x >= 4));
    const n = randInt(rng, 3, d - 1);
    const a = randInt(rng, 1, n - 1);
    return { expr: `${n}/${d} = ${a}/${d} + ?`, prompt: "missing", answer: { n: n - a, d }, mode: "frac", simplest: false };
  },
  multWhole(rng, lv, tier) {
    const d = pick(rng, denPool(lv, tier).filter((x) => x >= 3));
    const n = randInt(rng, 1, Math.min(3, d - 1));
    const k = randInt(rng, 2, 3 + tier);
    return { expr: `${k} × ${n}/${d}`, prompt: "evalSimplest", answer: rat(k * n, d), mode: "frac", simplest: true };
  },
  multFrac(rng, lv, tier) {
    const pa = pick(rng, [2, 3, 4, 5]);
    const pb = pick(rng, lv >= 5 ? [2, 3, 4, 5, 6, 8] : [2, 3, 4]);
    const a = { n: randInt(rng, 1, pa - 1), d: pa };
    const b = { n: randInt(rng, 1, pb - 1), d: pb };
    void tier;
    return { expr: `${tx(a)} × ${tx(b)}`, prompt: "evalSimplest", answer: mul(a, b), mode: "frac", simplest: true };
  },
  divUnit(rng) {
    const n = pick(rng, [2, 3, 4, 5]);
    const k = pick(rng, [2, 3, 4]);
    return { expr: `1/${n} ÷ ${k}`, prompt: "evalSimplest", answer: { n: 1, d: n * k }, mode: "frac", simplest: true };
  },
  wholeDivUnit(rng, _lv, tier) {
    const d = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
    const k = randInt(rng, 2, 2 + tier);
    return { expr: `${k} ÷ 1/${d}`, prompt: "howMany", answer: { n: k * d, d: 1 }, mode: "whole", simplest: false };
  },
  fracDivUnit(rng) {
    const u = pick(rng, [4, 6, 8, 10]);
    const m = randInt(rng, 2, u - 1);
    const total = rat(m, u);
    const per = pick(rng, [u, u * 2]);
    const answer = div(total, { n: 1, d: per });
    return { expr: `${total.n}/${total.d} ÷ 1/${per}`, prompt: "howMany", answer: { n: answer.n / answer.d, d: 1 }, mode: "whole", simplest: false };
  },
  ofQty(rng, lv, tier) {
    const d = pick(rng, denPool(lv, tier).filter((x) => x <= 10));
    const n = randInt(rng, 1, d - 1);
    const each = randInt(rng, 2, lv >= 4 ? 12 : 8);
    return { expr: `${n}/${d} of ${d * each}`, prompt: "whatIs", answer: { n: n * each, d: 1 }, mode: "whole", simplest: false };
  },
  simplify(rng, lv, tier) {
    void lv;
    const base = pick(rng, [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [2, 5], [3, 5], [5, 6], [3, 8], [5, 8], [7, 9], [4, 7], [7, 10]] as [number, number][]);
    const k = randInt(rng, 2, tier === 1 ? 3 : tier === 2 ? 4 : 6);
    const [bn, bd] = base;
    return { expr: `${bn * k}/${bd * k}`, prompt: "simplify", answer: { n: bn, d: bd }, mode: "frac", simplest: true };
  },
  toMixed(rng, _lv, tier) {
    const d = pick(rng, [2, 3, 4, 5, 6, 8]);
    const w = randInt(rng, 1, 2 + tier);
    const n = randInt(rng, 1, d - 1);
    return { expr: `${w * d + n}/${d}`, prompt: "toMixed", answer: { n: w * d + n, d }, mode: "mixed", simplest: true };
  },
  toImproper(rng, _lv, tier) {
    const d = pick(rng, [2, 3, 4, 5, 6, 8]);
    const w = randInt(rng, 1, 2 + tier);
    const n = randInt(rng, 1, d - 1);
    return { expr: `${w} ${n}/${d}`, prompt: "toImproper", answer: { n: w * d + n, d }, mode: "frac", simplest: false };
  },
  commonDen(rng) {
    const [p, q] = pick(rng, [[2, 3], [2, 5], [3, 4], [4, 6], [3, 6], [4, 5], [6, 8], [2, 7], [5, 10], [6, 9], [4, 10]] as [number, number][]);
    return { expr: `${randInt(rng, 1, p - 1)}/${p} ${randInt(rng, 1, q - 1)}/${q}`, prompt: "commonDen", answer: { n: lcm(p, q), d: 1 }, mode: "whole", simplest: false };
  },
  equivTop(rng, _lv, tier) {
    const base = pick(rng, [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [2, 5]] as [number, number][]);
    const k = randInt(rng, 2, 2 + tier);
    return { expr: `${base[0]}/${base[1]} = ?/${base[1] * k}`, prompt: "equivTop", answer: { n: base[0] * k, d: 1 }, mode: "whole", simplest: false };
  },
  tenthsToHundredths(rng) {
    const n = randInt(rng, 1, 9);
    return { expr: `${n}/10 = ?/100`, prompt: "equivTop", answer: { n: n * 10, d: 1 }, mode: "whole", simplest: false };
  },
  wholesSlices(rng, _lv, tier) {
    const d = pick(rng, [2, 3, 4, 5, 6, 8]);
    const w = randInt(rng, 2, 2 + tier);
    return { expr: `${w} × ${d}`, prompt: "slicesIn", answer: { n: w * d, d: 1 }, mode: "whole", simplest: false };
  },
  findWhole(rng, lv, tier) {
    void lv;
    const d = pick(rng, [2, 3, 4, 5]);
    const n = randInt(rng, 1, d - 1);
    const each = randInt(rng, 2, 3 + tier * 2);
    return { expr: `${n}/${d} = ${n * each}`, prompt: "findWhole", answer: { n: d * each, d: 1 }, mode: "whole", simplest: false };
  },
  complex(rng) {
    const a = { n: randInt(rng, 1, 3), d: pick(rng, [2, 3, 4, 5]) };
    const b = { n: randInt(rng, 1, 4), d: pick(rng, [2, 3, 5, 6]) };
    const A = rat(a.n, a.d);
    const B = rat(b.n, b.d);
    return { expr: `${tx(A)} ÷ ${tx(B)}`, prompt: "evalSimplest", answer: div(A, B), mode: "frac", simplest: true };
  },
  rate(rng) {
    const dist = rat(randInt(rng, 1, 4), pick(rng, [2, 3, 4, 5]));
    const time = rat(randInt(rng, 1, 3), pick(rng, [2, 3, 4]));
    return { expr: `${tx(dist)} ÷ ${tx(time)}`, prompt: "rate", answer: div(dist, time), mode: "frac", simplest: true };
  },
  divAsFrac(rng) {
    const b = pick(rng, [2, 3, 4, 5, 6, 8]);
    const a = randInt(rng, 1, b - 1);
    return { expr: `${a} ÷ ${b}`, prompt: "divAsFrac", answer: { n: a, d: b }, mode: "frac", simplest: false };
  },
};

/** Fallback answer choices for an oven question (also the balloons of a balloon version). */
export function arithOptions(rng: Rng, a: Arith): { correct: string; all: string[] } {
  const render = a.mode === "mixed" ? mixedText : text;
  const correct = a.mode === "whole" ? String(a.answer.n) : render(a.answer);
  let wrong: string[];
  if (a.mode === "whole") {
    const n = a.answer.n;
    const pool = [n + 1, n - 1, n + 2, n * 2, n + 10, Math.max(1, n - 2)].filter((x) => x > 0 && x !== n);
    wrong = [...new Set(shuffle(rng, pool))].slice(0, 3).map(String);
  } else {
    wrong = distractors(rng, a.answer, render);
  }
  return { correct, all: shuffle(rng, [correct, ...wrong]) };
}
