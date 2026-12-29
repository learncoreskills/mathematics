import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, keypadAsk, opts, pick, pickAsk, ri, type Ask, type Level, type Opt } from "./common.js";
import { dancePairs } from "./dancepairs.js";
import { fixPairs } from "./fixpairs.js";
import { gemDoors } from "./gemdoors.js";
import { lonelySock } from "./lonelysock.js";
import { worldGameDefiner } from "./defineGame.js";

// Primoria (number theory): crystal caves of pairs, multiples, factors, primes and powers. One generator per
// family; the activity picks the family and its settings, the continent (grade) and tier set how big the numbers get.

export type NtSpec =
  | { world: "nt"; family: "pairs"; kind: "count" | "left" }
  | { world: "nt"; family: "dancepairs" }
  | { world: "nt"; family: "fixpairs" }
  | { world: "nt"; family: "lonelysock" }
  | { world: "nt"; family: "gemdoors" }
  | { world: "nt"; family: "parity"; kind: "sort" | "pick" | "last" | "product" | "double" | "chart" }
  | { world: "nt"; family: "multiple"; kind: "pick" | "catch" | "hop" | "next" | "nth" }
  | { world: "nt"; family: "pattern"; kind: "ends" | "which" }
  | { world: "nt"; family: "factor"; kind: "missing" | "rect" | "catch" | "word" | "sort" | "common" | "pairsPick" }
  | { world: "nt"; family: "prime"; kind: "catch" | "sort" | "pick" }
  | { world: "nt"; family: "divis"; kind: "catch" | "sort" | "pick" | "detect"; rules: number[] }
  | { world: "nt"; family: "power"; kind: "calc" | "spot" | "notation"; p?: 2 | 3 | "both" }
  | { world: "nt"; family: "root"; kind: "sq" | "cube" | "est" | "trial" | "factors" }
  | { world: "nt"; family: "gcdlcm"; kind: "hcf" | "lcm" | "coprime" | "meet" | "tiles" | "euclid"; primes?: boolean }
  | { world: "nt"; family: "primeFactor"; kind: "tree" | "write" | "count" | "nFactors" }
  | { world: "nt"; family: "figurate"; kind: "next" | "handshake" | "which" }
  | { world: "nt"; family: "remainder"; kind: "rem" | "weekday" | "root" | "nines" | "lastDigit" };

const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const sup = (e: number): string => String(e).split("").map((c) => SUP[c]!).join("");
const pow = (b: number, e: number): string => (e === 1 ? String(b) : `${b}${sup(e)}`);

const isPrime = (n: number): boolean => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
const factorsOf = (n: number): number[] => {
  const out: number[] = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d);
  return out;
};
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;
const primeFactors = (n: number): number[] => {
  const out: number[] = [];
  let r = n;
  for (let d = 2; d * d <= r; d++) while (r % d === 0) { out.push(d); r /= d; }
  if (r > 1) out.push(r);
  return out;
};
/** `[2,2,3]` as `2² × 3`. */
const product = (pf: number[]): string => {
  const groups = new Map<number, number>();
  for (const p of pf) groups.set(p, (groups.get(p) ?? 0) + 1);
  return [...groups].map(([p, e]) => pow(p, e)).join(" × ");
};
const digitalRoot = (n: number): number => (n === 0 ? 0 : 1 + ((n - 1) % 9));

/** Biggest whole number a continent works with: K, G1 ... G6. */
const SIZE = [10, 20, 50, 100, 100, 100, 200];
const top = (l: Level, cap = SIZE[l.lv]!): number => Math.max(10, Math.round(cap * byTier(l.tier, 0.6, 0.85, 1)));

const uniq = (labels: string[]): Opt[] => opts([...new Set(labels)]);

/** `count` distinct strings, `correct` excluded: candidates first, then made-up fillers. */
function distinct(correct: string, candidates: string[], count: number, fill: (k: number) => string): string[] {
  const out: string[] = [];
  for (const c of candidates) if (c !== correct && !out.includes(c) && out.length < count) out.push(c);
  for (let k = 1; out.length < count && k < 400; k++) {
    const f = fill(k);
    if (f !== correct && !out.includes(f)) out.push(f);
  }
  return out;
}

/** `count` distinct whole numbers near `correct`, never equal to it and never below `min`. */
function nearby(rng: Rng, correct: number, count: number, min = 1, extra: number[] = []): number[] {
  const out: number[] = [];
  const add = (v: number): void => { if (v !== correct && v >= min && !out.includes(v) && out.length < count) out.push(v); };
  for (const v of shuffle(rng, extra)) add(v);
  for (let tries = 0; tries < 40; tries++) add(correct + ri(rng, -3, 3) * Math.max(1, Math.round(correct / 10)));
  for (let k = 1; out.length < count && k < 300; k++) { add(correct + k); add(correct - k); }
  return out;
}

/** A catch round: the right ones are caught, rule "all". */
function catchAsk(rng: Rng, target: string, items: { id: string; label: string }[], good: string[], prompt: string, vars: Ask["vars"] = {}): Ask {
  const ids = items.map((i) => i.id).sort();
  const caught = [...good].sort();
  return {
    game: "catch",
    payload: { target, items: shuffle(rng, items) },
    correctId: caught.join(","),
    options: uniq([caught.join(","), ids.join(","), caught.slice(0, -1).join(",") || ids[0]!]),
    prompt,
    vars,
    rule: { kind: "all", of: caught },
  };
}

/** A sort round: every item goes in a bin. */
function sortAsk(items: { id: string; label: string }[], bins: { id: string; label: string; icon?: string }[], binOf: (id: string) => string, prompt: string, vars: Ask["vars"] = {}): Ask {
  const answer = items.map((i) => `${i.id}=${binOf(i.id)}`).join(",");
  return {
    game: "sort",
    payload: { items, bins },
    correctId: answer,
    options: uniq([answer, items.map((i) => `${i.id}=${bins[0]!.id}`).join(","), items.map((i) => `${i.id}=${bins[bins.length - 1]!.id}`).join(",")]),
    prompt,
    vars,
  };
}

const textPicture = (text: string) => ({ kind: "text", text });

// ---------------------------------------------------------------- pairs, odd and even

function pairs(rng: Rng, l: Level, kind: "count" | "left"): Ask {
  const n = ri(rng, 2, byTier(l.tier, 8, 10, 10));
  const emoji = pick(rng, ["🧦", "🐞", "🍪", "⭐", "🐟", "🍎"]);
  const picture = { kind: "dots", count: n, emoji };
  if (kind === "count") {
    const answer = Math.floor(n / 2);
    return pickAsk(rng, answer, nearby(rng, answer, 3, 0, [n, answer + 1, Math.max(0, answer - 1)]), "pairsCount", {}, picture);
  }
  const left = n % 2 === 1;
  return pickAsk(rng, left ? "§nt.oneLeft" : "§nt.noneLeft", [left ? "§nt.noneLeft" : "§nt.oneLeft"], "pairsLeft", {}, picture);
}

const parityBins = (l: Level) =>
  l.lv <= 1
    ? [{ id: "even", label: "§nt.pairsUp", icon: "👯" }, { id: "odd", label: "§nt.leftOver", icon: "🧦" }]
    : [{ id: "even", label: "§nt.even", icon: "2️⃣" }, { id: "odd", label: "§nt.odd", icon: "1️⃣" }];

function parity(rng: Rng, l: Level, kind: "sort" | "pick" | "last" | "product" | "double" | "chart"): Ask {
  const max = l.lv === 0 ? 10 : top(l, Math.min(SIZE[l.lv]!, 999));
  if (kind === "sort") {
    const k = byTier(l.tier, 4, 5, 6);
    const nums = new Set<number>();
    while (nums.size < k) nums.add(ri(rng, 1, max));
    const list = [...nums];
    if (!list.some((n) => n % 2 === 0)) list[0] = list[0]! % 2 === 0 ? list[0]! : list[0]! + 1;
    if (!list.some((n) => n % 2 === 1)) list[1] = list[1]! + 1;
    return sortAsk(list.map((n) => ({ id: String(n), label: String(n) })), parityBins(l), (id) => (Number(id) % 2 === 0 ? "even" : "odd"), l.lv <= 1 ? "parityPairs" : "paritySort");
  }
  if (kind === "pick") {
    const n = ri(rng, 2, l.lv <= 1 ? 19 : max);
    const even = n % 2 === 0;
    const bins = parityBins(l);
    return pickAsk(rng, even ? bins[0]!.label : bins[1]!.label, [even ? bins[1]!.label : bins[0]!.label], "parityPick", { n }, l.lv <= 1 ? { kind: "dots", count: n, emoji: "⭐" } : textPicture(String(n)));
  }
  if (kind === "last") {
    const n = ri(rng, 12, Math.max(40, max));
    const last = n % 10;
    const wrong = [...new Set(String(n).split("").map(Number))].filter((d) => d !== last);
    return pickAsk(rng, last, nearby(rng, last, 3, 0, [...wrong, (last + 1) % 10, (last + 5) % 10]).filter((d) => d <= 9).slice(0, 3), "parityDigit", { n });
  }
  if (kind === "product") {
    const a = ri(rng, 2, byTier(l.tier, 9, 12, 25));
    const b = ri(rng, 2, byTier(l.tier, 9, 12, 25));
    const even = (a * b) % 2 === 0;
    return pickAsk(rng, even ? "§nt.even" : "§nt.odd", [even ? "§nt.odd" : "§nt.even"], "parityProduct", { a, b });
  }
  if (kind === "double") {
    const half = ri(rng, 2, byTier(l.tier, 9, 15, 40));
    return keypadAsk(rng, half, "double", { n: half * 2 }, `${half * 2} = ? + ?`, { maxLen: 3, spread: 3 });
  }
  const upTo = byTier(l.tier, 20, 30, 40);
  const wantEven = rng() < 0.5;
  const items = Array.from({ length: upTo }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }));
  const good = items.filter((i) => (Number(i.id) % 2 === 0) === wantEven).map((i) => i.id);
  return catchAsk(rng, wantEven ? "§nt.o.even" : "§nt.o.odd", items.slice(0, Math.min(items.length, 16)), good.filter((id) => Number(id) <= 16), "chart");
}

// ---------------------------------------------------------------- multiples

function multiple(rng: Rng, l: Level, kind: "pick" | "catch" | "hop" | "next" | "nth"): Ask {
  const k = ri(rng, 2, l.lv <= 2 ? 5 : l.lv === 3 ? 9 : 12);
  const max = top(l, Math.max(50, SIZE[l.lv]!));
  if (kind === "pick") {
    const m = k * ri(rng, 2, Math.max(3, Math.floor(max / k)));
    const wrong = nearby(rng, m, 8, 2, [m + 1, m - 1, m + 2, m - 2]).filter((v) => v % k !== 0).slice(0, 3);
    return pickAsk(rng, m, wrong, "multPick", { k });
  }
  if (kind === "catch") {
    const picks = new Set<number>();
    while (picks.size < 3) picks.add(k * ri(rng, 2, Math.max(3, Math.floor(max / k))));
    const others = new Set<number>();
    while (others.size < 5) { const v = ri(rng, 3, max); if (v % k !== 0) others.add(v); }
    const all = [...picks, ...others];
    return catchAsk(rng, "§nt.o.multiple", all.map((v) => ({ id: String(v), label: String(v) })), [...picks].map(String), "multCatch", { k });
  }
  if (kind === "hop") {
    const s = ri(rng, 1, max - 10);
    const next = (Math.floor(s / k) + 1) * k;
    const ticks = Array.from({ length: Math.max(11, k + 1) }, (_, i) => ({ id: String(s + i), label: String(s + i) }));
    return { game: "hop", payload: { ticks, start: 0 }, correctId: String(next), options: opts(ticks.map((t) => t.id)), prompt: "multHop", vars: { k, n: s } };
  }
  if (kind === "next") {
    const i = ri(rng, 3, 5);
    const seq = Array.from({ length: i }, (_, j) => k * (j + 1));
    return keypadAsk(rng, k * (i + 1), "multNext", { k }, `${seq.join(", ")}, ?`, { maxLen: 4, spread: k });
  }
  const i = ri(rng, 4, byTier(l.tier, 7, 9, 12));
  return keypadAsk(rng, k * i, "multNth", { k, i }, `${i} → ?`, { maxLen: 4, spread: k });
}

function pattern(rng: Rng, l: Level, kind: "ends" | "which"): Ask {
  const table = pick(rng, kind === "ends" || l.lv <= 2 ? [2, 5, 10] : [2, 5, 10, 4]);
  const rule = (t: number): string => (t === 5 ? "0 or 5" : t === 10 ? "0" : "0, 2, 4, 6 or 8");
  if (kind === "ends") {
    const pool = [5, 10, 2].filter((t) => t !== table);
    return pickAsk(rng, rule(table), pool.map(rule), "patEnds", { k: table });
  }
  const nums = Array.from({ length: 3 }, () => table * ri(rng, 2, 9));
  const wrong = [2, 3, 4, 5, 6, 7, 10].filter((t) => nums.some((n) => n % t !== 0)).filter((t) => t !== table);
  return pickAsk(rng, table, shuffle(rng, wrong).slice(0, 3), "patWhich", { list: nums.join(", ") });
}

// ---------------------------------------------------------------- factors

function composite(rng: Rng, lo: number, hi: number, minFactors = 4): number {
  for (let tries = 0; tries < 200; tries++) {
    const n = ri(rng, lo, hi);
    if (!isPrime(n) && factorsOf(n).length >= minFactors) return n;
  }
  return 12;
}

function factor(rng: Rng, l: Level, kind: "missing" | "rect" | "catch" | "word" | "sort" | "common" | "pairsPick"): Ask {
  const max = top(l, Math.min(SIZE[l.lv]!, 100));
  if (kind === "missing") {
    const n = composite(rng, 6, Math.min(max, 100));
    const fs = factorsOf(n).filter((f) => f > 1 && f < n);
    const a = pick(rng, fs);
    return keypadAsk(rng, n / a, "factorMissing", {}, `${n} = ${a} × ?`, { maxLen: 3, spread: 3 });
  }
  if (kind === "rect") {
    const n = composite(rng, 8, byTier(l.tier, 16, 24, 36));
    const pairsOf = factorsOf(n).filter((f) => f * f <= n).map((f) => `${f} × ${n / f}`);
    const right = pick(rng, pairsOf);
    const wrong = distinct(right, [`${n - 1} × 1`, `3 × ${Math.ceil(n / 3) + 1}`, `2 × ${n / 2 + 1}`, `4 × ${Math.ceil(n / 4) + 1}`], 3, (k) => `${k + 2} × ${n + k}`).filter((w) => {
      const [a, b] = w.split(" × ").map(Number);
      return a! * b! !== n;
    });
    return pickAsk(rng, right, wrong.slice(0, 3), "factorRect", { n });
  }
  if (kind === "pairsPick") {
    const n = composite(rng, 12, Math.min(max, 100), 6);
    const right = factorsOf(n).filter((f) => f * f <= n).map((f) => `${f} × ${n / f}`);
    const wrongPairs = [`${n - 1} × 1`, `2 × ${Math.floor(n / 2) + 1}`, `3 × ${Math.floor(n / 3) + 2}`, `5 × ${Math.floor(n / 5) + 1}`];
    const wrong = wrongPairs.filter((w) => { const [a, b] = w.split(" × ").map(Number); return a! * b! !== n; });
    return pickAsk(rng, pick(rng, right), wrong.slice(0, 3), "factorPairsPick", { n });
  }
  if (kind === "catch") {
    const n = composite(rng, 12, Math.min(max, byTier(l.tier, 30, 36, 60)), 4);
    const fs = factorsOf(n);
    const items = new Set(fs);
    for (let v = n - 1; items.size < Math.min(fs.length + 3, 12) && v > 1; v--) items.add(v);
    return catchAsk(rng, "§nt.o.factor", [...items].map((v) => ({ id: String(v), label: String(v) })), fs.filter((f) => items.has(f)).map(String), "factorCatch", { n });
  }
  if (kind === "word") {
    const a = ri(rng, 2, 9);
    const b = a * ri(rng, 2, 9);
    const aFirst = rng() < 0.5;
    const x = aFirst ? a : b;
    const y = aFirst ? b : a;
    return pickAsk(rng, aFirst ? "§nt.factor" : "§nt.multiple", [aFirst ? "§nt.multiple" : "§nt.factor"], "wordFit", { x, y });
  }
  if (kind === "sort") {
    const n = ri(rng, 4, 12) * 2;
    const facts = factorsOf(n).filter((f) => f > 1 && f < n);
    const f1 = shuffle(rng, facts).slice(0, 2);
    const mult = [n * 2, n * 3, n * ri(rng, 2, 4) + n].filter((v, i, a) => a.indexOf(v) === i).slice(0, 2);
    const neither: number[] = [];
    for (let v = 5; neither.length < 2 && v < 99; v += 1) if (n % v !== 0 && v % n !== 0 && v !== n && !f1.includes(v) && !mult.includes(v) && rng() < 0.2) neither.push(v);
    while (neither.length < 2) neither.push(n + 1 + neither.length * 2);
    const items = shuffle(rng, [...f1, ...mult, ...neither]).map((v) => ({ id: String(v), label: String(v) }));
    const bins = [{ id: "factor", label: "§nt.factor", icon: "🔹" }, { id: "multiple", label: "§nt.multiple", icon: "🔷" }, { id: "neither", label: "§nt.neither", icon: "▫️" }];
    return sortAsk(items, bins, (id) => (n % Number(id) === 0 ? "factor" : Number(id) % n === 0 ? "multiple" : "neither"), "factorSort", { n });
  }
  // common
  const g = pick(rng, [2, 3, 4, 6]);
  const a = g * ri(rng, 2, 6);
  let b = g * ri(rng, 2, 6);
  if (a === b) b += g;
  const common = factorsOf(gcd(a, b));
  const items = new Set([...common, ...factorsOf(a), ...factorsOf(b)]);
  const list = [...items].sort((x, y) => x - y).slice(0, 10);
  return catchAsk(rng, "§nt.o.common", list.map((v) => ({ id: String(v), label: String(v) })), common.filter((c) => list.includes(c)).map(String), "factorCommon", { a, b });
}

// ---------------------------------------------------------------- primes and divisibility

function prime(rng: Rng, l: Level, kind: "catch" | "sort" | "pick"): Ask {
  const max = l.lv <= 3 ? 30 : l.lv === 4 ? 60 : 100;
  const range = (): number => ri(rng, 2, byTier(l.tier, Math.min(max, 30), Math.min(max, 60), max));
  if (kind === "catch") {
    const set = new Set<number>();
    const primes: number[] = [];
    while (set.size < 12) {
      const v = range();
      if (!set.has(v)) { set.add(v); if (isPrime(v)) primes.push(v); }
    }
    if (primes.length < 2) { set.delete([...set].find((v) => !isPrime(v))!); set.add(7); primes.push(7); set.add(13); primes.push(13); }
    const all = [...set];
    return catchAsk(rng, "§nt.o.prime", all.map((v) => ({ id: String(v), label: String(v) })), all.filter(isPrime).map(String), "primeCatch");
  }
  if (kind === "sort") {
    const set = new Set<number>();
    while (set.size < 6) set.add(range());
    const list = [...set];
    if (!list.some(isPrime)) list[0] = 11;
    if (list.every(isPrime)) list[1] = 15;
    return sortAsk(list.map((v) => ({ id: String(v), label: String(v) })), [{ id: "prime", label: "§nt.prime", icon: "💎" }, { id: "composite", label: "§nt.composite", icon: "🪨" }], (id) => (isPrime(Number(id)) ? "prime" : "composite"), "primeSort");
  }
  const wantPrime = rng() < 0.5;
  const pool: number[] = [];
  for (let v = 4; v <= max; v++) pool.push(v);
  const good = shuffle(rng, pool.filter((v) => isPrime(v) === wantPrime))[0]!;
  const hard = pool.filter((v) => isPrime(v) !== wantPrime && (wantPrime ? v % 2 === 1 && v % 3 !== 0 : true));
  const wrong = shuffle(rng, hard).slice(0, 3);
  return pickAsk(rng, good, wrong, wantPrime ? "primePick" : "compositePick", {});
}

const RULE_TEXT: Record<number, (n: number) => boolean> = {
  2: (n) => n % 2 === 0, 3: (n) => n % 3 === 0, 4: (n) => n % 4 === 0, 5: (n) => n % 5 === 0,
  6: (n) => n % 6 === 0, 8: (n) => n % 8 === 0, 9: (n) => n % 9 === 0, 10: (n) => n % 10 === 0, 11: (n) => n % 11 === 0,
};

function divis(rng: Rng, l: Level, kind: "catch" | "sort" | "pick" | "detect", rules: number[]): Ask {
  const d = pick(rng, rules);
  const hi = byTier(l.tier, 99, 999, l.lv >= 5 ? 9999 : 999);
  const ok = RULE_TEXT[d]!;
  const num = (): number => ri(rng, 12, hi);
  if (kind === "catch") {
    const set = new Set<number>();
    while (set.size < 4) { const v = num(); if (ok(v)) set.add(v); }
    const yes = [...set];
    while (set.size < 9) { const v = num(); if (!ok(v)) set.add(v); }
    return catchAsk(rng, "§nt.o.divisible", [...set].map((v) => ({ id: String(v), label: String(v) })), yes.map(String), "divisCatch", { d });
  }
  if (kind === "sort") {
    const set = new Set<number>();
    while (set.size < 3) { const v = num(); if (ok(v)) set.add(v); }
    while (set.size < 6) { const v = num(); if (!ok(v)) set.add(v); }
    return sortAsk(shuffle(rng, [...set]).map((v) => ({ id: String(v), label: String(v) })), [{ id: "yes", label: "§nt.divisible", icon: "✅" }, { id: "no", label: "§nt.notDivisible", icon: "❌" }], (id) => (ok(Number(id)) ? "yes" : "no"), "divisSort", { d });
  }
  if (kind === "pick") {
    let good = num();
    while (!ok(good)) good = num();
    const wrong: number[] = [];
    while (wrong.length < 3) { const v = num(); if (!ok(v) && !wrong.includes(v)) wrong.push(v); }
    return pickAsk(rng, good, wrong, "divisPick", { d });
  }
  const tests = [2, 3, 4, 5, 6, 9, 10].filter((t) => rules.includes(t) || rules.length > 4);
  let n = num();
  for (let tries = 0; tries < 200; tries++) {
    n = ri(rng, 100, hi);
    if (tests.filter((t) => n % t === 0).length === 1) break;
  }
  const yes = tests.filter((t) => n % t === 0);
  const right = yes.length ? yes[0]! : tests[0]!;
  const wrong = tests.filter((t) => n % t !== 0);
  return pickAsk(rng, right, wrong.slice(0, 3), "divisDetect", { n });
}

// ---------------------------------------------------------------- powers and roots

function power(rng: Rng, l: Level, kind: "calc" | "spot" | "notation", p: 2 | 3 | "both"): Ask {
  const exp = p === "both" ? pick(rng, [2, 3] as const) : p;
  const baseMax = exp === 2 ? byTier(l.tier, 6, 10, 12) : byTier(l.tier, 3, 4, 5);
  if (kind === "calc") {
    const b = ri(rng, 2, baseMax);
    return keypadAsk(rng, b ** exp, exp === 2 ? "sqCalc" : "cubeCalc", { b }, `${b}${sup(exp)} = ?`, { maxLen: 4, spread: b });
  }
  if (kind === "notation") {
    const b = ri(rng, 2, 6);
    const e = ri(rng, 2, 4);
    const written = Array(e).fill(b).join(" × ");
    const right = pow(b, e);
    const wrong = distinct(right, [pow(e, b), `${b} × ${e}`, pow(b, e + 1), pow(b, e - 1)], 3, (k) => `${b + k}${sup(e)}`);
    return pickAsk(rng, right, wrong, "powNotation", { expr: written });
  }
  const limit = exp === 2 ? 150 : 130;
  const good = new Set<number>();
  for (let b = 2; b ** exp <= limit && good.size < 4; b++) if (rng() < 0.7) good.add(b ** exp);
  if (good.size < 2) { good.add(exp === 2 ? 16 : 27); good.add(exp === 2 ? 49 : 64); }
  const set = new Set(good);
  while (set.size < 9) { const v = ri(rng, 5, limit); if (!Number.isInteger(Math.round(v ** (1 / exp))) || Math.round(v ** (1 / exp)) ** exp !== v) set.add(v); }
  return catchAsk(rng, exp === 2 ? "§nt.o.square" : "§nt.o.cube", [...set].map((v) => ({ id: String(v), label: String(v) })), [...good].map(String), "powSpot");
}

function root(rng: Rng, l: Level, kind: "sq" | "cube" | "est" | "trial" | "factors"): Ask {
  if (kind === "sq") {
    const b = ri(rng, 2, byTier(l.tier, 10, 12, 15));
    return keypadAsk(rng, b, "rootSq", { n: b * b }, `√${b * b} = ?`, { maxLen: 3, spread: 3 });
  }
  if (kind === "cube") {
    const b = ri(rng, 2, byTier(l.tier, 5, 8, 10));
    return keypadAsk(rng, b, "rootCube", { n: b ** 3 }, `∛${b ** 3} = ?`, { maxLen: 3, spread: 2 });
  }
  if (kind === "est") {
    const lo = ri(rng, 2, byTier(l.tier, 9, 11, 14));
    const n = ri(rng, lo * lo + 1, (lo + 1) ** 2 - 1);
    const label = (a: number): string => `${a} §nt.and ${a + 1}`;
    return pickAsk(rng, label(lo), [label(lo - 1), label(lo + 1), label(lo + 2)].filter((w) => w !== label(lo)), "rootEst", { n });
  }
  if (kind === "trial") {
    const lo = ri(rng, 3, 9);
    const n = ri(rng, lo * lo + 1, (lo + 1) ** 2 - 1);
    const guess = Math.round((lo + ri(rng, 1, 9) / 10) * 10) / 10;
    const sq = Math.round(guess * guess * 100) / 100;
    const tooBig = sq > n;
    return pickAsk(rng, tooBig ? "§nt.tooBig" : "§nt.tooSmall", [tooBig ? "§nt.tooSmall" : "§nt.tooBig"], "rootTrial", { n, g: guess, sq });
  }
  const sqRoot = rng() < 0.6 || l.lv < 6;
  const a = ri(rng, 1, 3);
  const b = ri(rng, 1, 2);
  const c = ri(rng, 0, 1);
  if (sqRoot) {
    const expr = [pow(2, 2 * a), pow(3, 2 * b), c ? pow(5, 2) : ""].filter(Boolean).join(" × ");
    return keypadAsk(rng, 2 ** a * 3 ** b * (c ? 5 : 1), "rootFactors", {}, `√(${expr}) = ?`, { maxLen: 4, spread: 6 });
  }
  const expr = [pow(2, 3 * a), pow(3, 3 * b)].join(" × ");
  return keypadAsk(rng, 2 ** a * 3 ** b, "rootFactorsCube", {}, `∛(${expr}) = ?`, { maxLen: 4, spread: 6 });
}

// ---------------------------------------------------------------- HCF, LCM, factorisation

function gcdlcm(rng: Rng, l: Level, kind: "hcf" | "lcm" | "coprime" | "meet" | "tiles" | "euclid", primes: boolean): Ask {
  const small = l.lv <= 4 ? [2, 3, 4, 5, 6, 8, 9, 10, 12] : [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 24];
  const pair = (): [number, number] => {
    for (let tries = 0; tries < 100; tries++) {
      const a = pick(rng, small);
      const b = pick(rng, small);
      if (a !== b && gcd(a, b) > 1 && lcm(a, b) <= 120) return [a, b];
    }
    return [4, 6];
  };
  if (kind === "coprime") {
    const nums = shuffle(rng, [4, 6, 8, 9, 10, 12, 14, 15, 16, 21, 25]);
    const rightPair = pick(rng, [[8, 15], [9, 14], [4, 9], [10, 21], [14, 15], [16, 25], [6, 25], [8, 9]]);
    const wrongPairs = shuffle(rng, [[6, 9], [8, 12], [10, 15], [14, 21], [12, 18], [9, 15], [4, 10]]).slice(0, 3);
    const show = (p: number[]): string => `${p[0]} and ${p[1]}`.replace(" and ", " §nt.and ");
    void nums;
    return pickAsk(rng, show(rightPair), wrongPairs.map(show), "coprime", {});
  }
  const [a, b] = pair();
  if (kind === "meet") return keypadAsk(rng, lcm(a, b), "lcmMeet", { a, b }, `${a}, ${b} → ?`, { maxLen: 3, spread: 6 });
  if (kind === "tiles") {
    const g = pick(rng, [2, 3, 4, 5, 6]);
    const w = g * ri(rng, 2, 6);
    let h = g * ri(rng, 2, 6);
    if (h === w) h += g;
    return keypadAsk(rng, gcd(w, h), "hcfTiles", { a: w, b: h }, `${w} × ${h} → ?`, { maxLen: 3, spread: 3 });
  }
  if (kind === "euclid") {
    const x = ri(rng, 4, 12) * ri(rng, 2, 4);
    const y = ri(rng, 4, 15) * 3;
    const [big, sm] = x > y ? [x, y] : [y, x];
    return keypadAsk(rng, gcd(big, sm), "euclid", { a: big, b: sm, r: big % sm }, `${big}, ${sm} → ?`, { maxLen: 3, spread: 3 });
  }
  if (primes) {
    const fa = primeFactors(a * (rng() < 0.5 ? 2 : 3));
    const fb = primeFactors(b * (rng() < 0.5 ? 3 : 2));
    const A = fa.reduce((x, y) => x * y, 1);
    const B = fb.reduce((x, y) => x * y, 1);
    const shown = `${A} = ${product(fa)}, ${B} = ${product(fb)}`;
    return keypadAsk(rng, kind === "hcf" ? gcd(A, B) : lcm(A, B), kind === "hcf" ? "hcfPrimes" : "lcmPrimes", { shown }, `${A}, ${B} → ?`, { maxLen: 4, spread: 6 });
  }
  return keypadAsk(rng, kind === "hcf" ? gcd(a, b) : lcm(a, b), kind === "hcf" ? "hcf" : "lcm", { a, b }, `${a}, ${b} → ?`, { maxLen: 4, spread: 4 });
}

function primeFactorQ(rng: Rng, l: Level, kind: "tree" | "write" | "count" | "nFactors"): Ask {
  const n = composite(rng, 12, l.lv >= 6 ? 360 : byTier(l.tier, 40, 60, 100), 4);
  const pf = primeFactors(n);
  if (kind === "tree") {
    const p = pick(rng, [...new Set(pf)]);
    const rest = n / p;
    return keypadAsk(rng, rest, "treeStep", { n, p }, `${n} = ${p} × ?`, { maxLen: 3, spread: 4 });
  }
  if (kind === "count") return keypadAsk(rng, pf.length, "pfCount", { n }, `${n} → ?`, { maxLen: 2, spread: 2 });
  if (kind === "nFactors") {
    const groups = new Map<number, number>();
    for (const p of pf) groups.set(p, (groups.get(p) ?? 0) + 1);
    const e = [...groups.values()];
    const count = e.reduce((acc, x) => acc * (x + 1), 1);
    return keypadAsk(rng, count, "nFactors", { expr: product(pf) }, `${product(pf)} → ?`, { maxLen: 3, spread: 3 });
  }
  const right = product(pf);
  const wrong = distinct(right, [product(primeFactors(n + 1)), product([...pf.slice(1), pf[0]! === 2 ? 3 : 2]), pf.length > 1 ? [...new Set(pf)].join(" × ") : `${n - 1} × 1`, `${factorsOf(n)[1]} × ${n / factorsOf(n)[1]!}`], 3, (k) => product([...pf, k + 4]))
    .filter((w) => w !== right);
  return pickAsk(rng, right, wrong.slice(0, 3), "pfWrite", { n });
}

// ---------------------------------------------------------------- number patterns and remainders

const tri = (n: number): number => (n * (n + 1)) / 2;

function figurate(rng: Rng, l: Level, kind: "next" | "handshake" | "which"): Ask {
  if (kind === "handshake") {
    const n = ri(rng, 3, byTier(l.tier, 6, 8, 12));
    return keypadAsk(rng, tri(n - 1), "handshake", { n }, `${n} → ?`, { maxLen: 3, spread: 3 });
  }
  const type = pick(rng, ["tri", "sq", "cube"] as const);
  const f = type === "tri" ? tri : type === "sq" ? (n: number) => n * n : (n: number) => n ** 3;
  const start = ri(rng, 1, 3);
  const seq = [0, 1, 2, 3].map((i) => f(start + i));
  if (kind === "next") return keypadAsk(rng, f(start + 4), "figNext", {}, `${seq.join(", ")}, ?`, { maxLen: 4, spread: 6 });
  const names = { tri: "§nt.triangular", sq: "§nt.squareNums", cube: "§nt.cubeNums" } as const;
  return pickAsk(rng, names[type], Object.values(names).filter((n) => n !== names[type]), "figWhich", { list: seq.join(", ") });
}

function remainder(rng: Rng, l: Level, kind: "rem" | "weekday" | "root" | "nines" | "lastDigit"): Ask {
  if (kind === "rem") {
    const d = ri(rng, 3, l.lv <= 4 ? 9 : 12);
    const q = ri(rng, 3, 15);
    const r = ri(rng, 1, d - 1);
    return keypadAsk(rng, r, "remQ", { n: d * q + r, d }, `${d * q + r} ÷ ${d} → ?`, { maxLen: 2, spread: 2 });
  }
  if (kind === "weekday") {
    const today = ri(rng, 0, 6);
    const days = ri(rng, 10, byTier(l.tier, 30, 60, 100));
    const target = (today + days) % 7;
    const day = (i: number): string => `§nt.day.${i}`;
    const wrong = [1, 2, 3].map((k) => day((target + k * 2) % 7));
    return pickAsk(rng, day(target), [...new Set(wrong)].filter((w) => w !== day(target)), "remWeekday", { $today: `nt.day.${today}`, n: days });
  }
  if (kind === "root") {
    const n = ri(rng, 100, byTier(l.tier, 999, 9999, 99999));
    return keypadAsk(rng, digitalRoot(n), "digitalRoot", { n }, `${n} → ?`, { maxLen: 1, spread: 2 });
  }
  if (kind === "nines") {
    const a = ri(rng, 12, 99);
    const b = ri(rng, 12, 99);
    const right = a * b;
    const lie = rng() < 0.5;
    const shown = lie ? right + pick(rng, [1, 2, 10, -1, -10]) : right;
    const bad = digitalRoot(digitalRoot(a) * digitalRoot(b)) !== digitalRoot(shown);
    return pickAsk(rng, bad ? "§nt.definitelyWrong" : "§nt.couldBeRight", [bad ? "§nt.couldBeRight" : "§nt.definitelyWrong"], "ninesCheck", { a, b, c: shown });
  }
  const b = pick(rng, [2, 3, 7, 8, 9]);
  const cycle: number[] = [];
  for (let k = 1; k <= 4; k++) cycle.push(Number(String(BigInt(b) ** BigInt(k)).slice(-1)));
  const n = ri(rng, 5, byTier(l.tier, 12, 20, 40));
  return keypadAsk(rng, cycle[(n - 1) % 4]!, "lastDigitPow", { b, n }, `${b}${sup(n)} → ?`, { maxLen: 1, spread: 3 });
}

export function rollPrimoria(spec: NtSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "pairs": return pairs(rng, l, spec.kind);
    case "dancepairs": return dancePairs(rng, l);
    case "fixpairs": return fixPairs(rng, l);
    case "lonelysock": return lonelySock(rng, l);
    case "gemdoors": return gemDoors(rng, l);
    case "parity": return parity(rng, l, spec.kind);
    case "multiple": return multiple(rng, l, spec.kind);
    case "pattern": return pattern(rng, l, spec.kind);
    case "factor": return factor(rng, l, spec.kind);
    case "prime": return prime(rng, l, spec.kind);
    case "divis": return divis(rng, l, spec.kind, spec.rules);
    case "power": return power(rng, l, spec.kind, spec.p ?? "both");
    case "root": return root(rng, l, spec.kind);
    case "gcdlcm": return gcdlcm(rng, l, spec.kind, spec.primes === true);
    case "primeFactor": return primeFactorQ(rng, l, spec.kind);
    case "figurate": return figurate(rng, l, spec.kind);
    case "remainder": return remainder(rng, l, spec.kind);
  }
}

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollPrimoria);
