import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ashore } from "./ashore.js";
import { barrel } from "./barrel.js";
import { coconutRaft } from "./coconutraft.js";
import { shellFlash } from "./shellflash.js";
import { bridgeHop } from "./bridgehop.js";
import { teenTrain } from "./teentrain.js";
import { dealOut } from "./dealout.js";
import { fairStamp } from "./fairstamp.js";
import { partyBags } from "./partybags.js";
import { nibbles } from "./nibbles.js";
import { signBridge } from "./signbridge.js";
import { sketch } from "./sketch.js";
import { storylines } from "./storylines.js";
import { signboard } from "./signboard.js";
import { ferry } from "./ferry.js";
import { tenTray } from "./tentray.js";
import { shellPop } from "./shellpop.js";
import { factCratesRound } from "./factcrates.js";
import { factFish } from "./factfish.js";
import { fingerHands } from "./fingerHands.js";
import { skyGate } from "./skygate.js";
import { tideCrabs } from "./tidecrabs.js";
import { byTier, catchRound,tagWrong, clean, fixed, keypadAsk, opts, pick, pickAsk, ri, sortRound, wrongNumbers, type Ask, type Level } from "./common.js";
import { keepPlausible } from "./slips.js";
import { worldGameDefiner } from "./defineGame.js";

// Operon Isles (operations): islands joined by plus, minus, times and share ferries. One generator per family; the
// activity picks the family and its settings, the continent (grade) and tier set how big the numbers get.

export type OpSpec =
  | { world: "op"; family: "story"; kind: "join" | "separate" | "choose" | "solve" | "missing" | "sentence" | "oneMore" | "oneLess" }
  | { world: "op"; family: "ashore" }
  | { world: "op"; family: "barrel" }
  | { world: "op"; family: "coconutraft" }
  | { world: "op"; family: "shellflash" }
  | { world: "op"; family: "bridgehop" }
  | { world: "op"; family: "teentrain" }
  | { world: "op"; family: "dealout" }
  | { world: "op"; family: "fairstamp" }
  | { world: "op"; family: "partybags" }
  | { world: "op"; family: "tidecrabs" }
  | { world: "op"; family: "nibbles" }
  | { world: "op"; family: "signbridge" }
  | { world: "op"; family: "sketch" }
  | { world: "op"; family: "storylines" }
  | { world: "op"; family: "signboard" }
  | { world: "op"; family: "ferry" }
  | { world: "op"; family: "tentray" }
  | { world: "op"; family: "shellpop" }
  | { world: "op"; family: "factfish" }
  | { world: "op"; family: "factcrates" }
  | { world: "op"; family: "hands" }
  | { world: "op"; family: "skygate" }
  | { world: "op"; family: "bond";kind: "pick" | "type" | "catch" | "trio" | "trioPair"; total?: 10 | 20 }
  | { world: "op"; family: "fact"; kind: "type" | "pick" | "missing" | "related" | "family" | "bridge" | "orderSums"; op?: "add" | "sub" | "both"; cap?: 5 | 10 | 20 }
  | { world: "op"; family: "swap"; kind: "add" | "mul" | "same" | "inverse" | "check"; ops?: ("+" | "−" | "×" | "÷")[] }
  | { world: "op"; family: "mental"; kind: "tens" | "addTo" | "jump" | "jumpMid"; op?: "add" | "sub" | "both" }
  | { world: "op"; family: "column"; kind: "add" | "sub" | "carry" | "trade" | "zeros" | "error" | "estimate" | "several" | "decimal" | "blocks" }
  | { world: "op"; family: "group"; kind: "sentence" | "total" | "array" | "shareGroup" | "fair" | "fairNot" | "skip" }
  | { world: "op"; family: "table"; kind: "type" | "gap" | "divide" | "pick" | "hop" | "zeroOne" | "duel" | "catch" | "skip"; tables?: number[] }
  | { world: "op"; family: "mult"; kind: "tens" | "calc" | "partials" | "partialWhy" | "decimal" | "decScale" | "area" | "money"; da?: number; db?: number }
  | { world: "op"; family: "divide"; kind: "exact" | "quot" | "rem" | "withRem" | "action" | "chunk" | "decimal" | "equalQuot" | "fit" }
  | { world: "op"; family: "order"; kind: "eval" | "which" | "mia" | "bracket"; mode?: "plain" | "brackets" | "pow" | "neg" | "any" }
  | { world: "op"; family: "law"; kind: "split" | "distrib" | "three" | "bestPair" | "times" | "more" | "index" | "indexSlip" | "binomial" | "matchArea" | "expand" | "method" };

const THINGS = ["🍎", "🐟", "🍪", "⭐", "🐞", "🐚"];
const rep = (e: string, n: number): string => e.repeat(n);
const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const sup = (e: number): string => String(e).split("").map((c) => SUP[c]!).join("");
const text = (t: string) => ({ kind: "text", text: t });

/** `count` distinct whole numbers near `correct`, never equal to it and never below `min`. */
function near(rng: Rng, correct: number, count: number, min = 0, extra: number[] = [], spread = 3): number[] {
  return wrongNumbers(rng, correct, extra, count, spread, (n) => n >= min);
}

/** A `d`-digit number with no leading zero. */
const digits = (rng: Rng, d: number): number => ri(rng, 10 ** (d - 1), 10 ** d - 1);

/** A `d`-digit number with no zero digit, so every place-value part is visible. */
const digitsNz = (rng: Rng, d: number): number => {
  for (let g = 0; g < 100; g++) { const n = digits(rng, d); if (!String(n).includes("0")) return n; }
  return Number("1".repeat(d));
};

/** The sum a child gets by adding each column alone and never carrying (misconception `forgot-carry`). */
export function sumNoCarry(a: number, b: number): number {
  const x = String(a).padStart(String(b).length, "0");
  const y = String(b).padStart(x.length, "0");
  return Number(x.split("").map((d, i) => (Number(d) + Number(y[i])) % 10).join(""));
}

/** The difference a child gets by always taking the smaller digit from the larger (`smaller-from-larger`). */
export function diffSmallFromLarge(a: number, b: number): number {
  const x = String(a).padStart(String(b).length, "0");
  const y = String(b).padStart(x.length, "0");
  return Number(x.split("").map((d, i) => Math.abs(Number(d) - Number(y[i]))).join(""));
}

/** Digits a continent's column work uses (K ... G6), shrunk a little at tier 1. */
const COL = [2, 2, 2, 3, 4, 5, 6];
const colDigits = (l: Level): number => Math.max(2, COL[l.lv]! - (l.tier === 1 ? 1 : 0));

/** Strings made distinct and at least `count` long by adding filler candidates. */
function labelsOf(correct: string, wrong: string[], count = 3): string[] {
  const out: string[] = [];
  for (const w of wrong) if (w !== correct && !out.includes(w) && out.length < count) out.push(w);
  return out;
}

// ---------------------------------------------------------------- stories (join, separate, which sign)

function story(rng: Rng, l: Level, kind: "join" | "separate" | "choose" | "solve" | "missing" | "sentence" | "oneMore" | "oneLess"): Ask {
  const cap = byTier(l.tier, 5, 8, 10);
  const e = pick(rng, THINGS);
  const a = ri(rng, 1, cap - 1);
  const b = ri(rng, 1, cap - a);
  const join = rng() < 0.5;
  const big = ri(rng, 3, cap);
  const small = ri(rng, 1, big - 1);
  if (kind === "join") return pickAsk(rng, a + b, near(rng, a + b, 3, 0, [a, b, a + b + 1, a + b - 1]), "storyJoin", { a, b, e }, text(`${rep(e, a)}  +  ${rep(e, b)}`));
  if (kind === "separate") return pickAsk(rng, big - small, near(rng, big - small, 3, 0, [big, small, big - small + 1]), "storySep", { a: big, b: small, e }, text(rep(e, big)));
  if (kind === "choose") return join
    ? pickAsk(rng, "+", ["−"], "storyPlus", { a, b, e })
    : pickAsk(rng, "−", ["+"], "storyMinus", { a: big, b: small, e });
  if (kind === "solve") return join
    ? keypadAsk(rng, a + b, "storyJoin", { a, b, e }, `${a} + ${b} = ?`, { maxLen: 2, spread: 2 })
    : keypadAsk(rng, big - small, "storySep", { a: big, b: small, e }, `${big} − ${small} = ?`, { maxLen: 2, spread: 2 });
  if (kind === "missing") return keypadAsk(rng, b, "storyMissing", { a, t: a + b, e }, `${a} + ? = ${a + b}`, { maxLen: 2, spread: 2 });
  if (kind === "sentence") {
    const right = join ? `${a} + ${b} = ${a + b}` : `${big} − ${small} = ${big - small}`;
    const wrong = join
      ? [`${a} − ${b} = ${a - b}`, `${a} + ${b} = ${a + b + 1}`, `${b} − ${a} = ${b - a}`]
      : [`${big} + ${small} = ${big + small}`, `${big} − ${small} = ${big - small + 1}`, `${small} + ${big} = ${big - small}`];
    return pickAsk(rng, right, labelsOf(right, wrong), join ? "storySentJoin" : "storySentSep", join ? { a, b, e } : { a: big, b: small, e });
  }
  if (kind === "oneMore") {
    const n = ri(rng, 1, cap - 1);
    return pickAsk(rng, n + 1, near(rng, n + 1, 3, 0, [n, n + 2, n - 1]), "oneMore", { n }, text(rep(e, n)));
  }
  const n = ri(rng, 2, cap);
  return pickAsk(rng, n - 1, near(rng, n - 1, 3, 0, [n, n - 2, n + 1]), "oneLess", { n }, text(rep(e, n)));
}

// ---------------------------------------------------------------- bonds (make ten, make twenty)

function bond(rng: Rng, l: Level, kind: "pick" | "type" | "catch" | "trio" | "trioPair", total?: 10 | 20): Ask {
  const t = total ?? (l.lv <= 1 ? 10 : 20);
  if (kind === "pick" || kind === "type") {
    const a = ri(rng, 1, t - 1);
    return kind === "pick"
      ? pickAsk(rng, t - a, near(rng, t - a, 3, 0, [a, t - a + 1, t - a - 1]), "bondPick", { a, t })
      : keypadAsk(rng, t - a, "bondType", { a, t }, `${a} + ? = ${t}`, { maxLen: 2, spread: 3 });
  }
  if (kind === "catch") {
    const labels = new Set<string>();
    const good: string[] = [];
    const goodCount = byTier(l.tier, 3, 4, 4);
    while (good.length < goodCount) {
      const x = ri(rng, 0, t);
      const lab = `${x} + ${t - x}`;
      if (!labels.has(lab) && !labels.has(`${t - x} + ${x}`)) { labels.add(lab); good.push(lab); }
    }
    let guard = 0;
    while (labels.size < goodCount + 4 && guard++ < 200) {
      const x = ri(rng, 0, t);
      const y = t + (rng() < 0.5 ? -1 : 1) * ri(rng, 1, 3) - x;
      if (y < 0 || x + y === t) continue;
      const lab = `${x} + ${y}`;
      if (!labels.has(lab) && !labels.has(`${y} + ${x}`)) labels.add(lab);
    }
    return catchRound(rng, `= ${t}`, [...labels].map((x) => ({ id: x, label: x })), good, "bondCatch", { t });
  }
  const a = ri(rng, 1, 9);
  let c = ri(rng, 2, 9);
  while (c === a || c === 10 - a || a === 5) { c = ri(rng, 2, 9); if (a === 5) return bond(rng, l, kind, total); }
  const nums = shuffle(rng, [a, 10 - a, c]);
  if (kind === "trio") return keypadAsk(rng, 10 + c, "bondTrio", {}, `${nums.join(" + ")} = ?`, { maxLen: 2, spread: 3 });
  const pairs = [[nums[0]!, nums[1]!], [nums[0]!, nums[2]!], [nums[1]!, nums[2]!]].map(([x, y]) => `${Math.min(x!, y!)} + ${Math.max(x!, y!)}`);
  const right = `${Math.min(a, 10 - a)} + ${Math.max(a, 10 - a)}`;
  return pickAsk(rng, right, pairs.filter((p) => p !== right), "bondTrioPair", { list: nums.join(", ") });
}

// ---------------------------------------------------------------- facts within 5, 10, 20

function fact(rng: Rng, l: Level, kind: "type" | "pick" | "missing" | "related" | "family" | "bridge" | "orderSums", op: "add" | "sub" | "both", cap?: 5 | 10 | 20): Ask {
  const top = cap ?? (l.lv <= 1 ? 10 : 20);
  const hi = Math.max(top === 5 ? 5 : 6, Math.round(top * byTier(l.tier, 0.6, 0.8, 1)));
  const add = op === "add" || (op === "both" && rng() < 0.5);
  const x = ri(rng, 1, hi - 1);
  const y = ri(rng, 1, hi - x);
  const c = x + y;
  const sumLabel = `${x} + ${y}`;
  const diffLabel = `${c} − ${y}`;
  if (kind === "bridge") {
    const a = ri(rng, 6, 9);
    const b = ri(rng, 11 - a, 9);
    return keypadAsk(rng, a + b - 10, "factBridge", { a, b }, `${a} + ${b} = 10 + ?`, { maxLen: 2, spread: 2 });
  }
  if (kind === "orderSums") {
    const set = new Map<number, string>();
    while (set.size < 4) {
      const p = ri(rng, 2, 9);
      const q = ri(rng, 2, 9);
      if (!set.has(p + q)) set.set(p + q, `${p} + ${q}`);
    }
    const sorted = [...set].sort((u, v) => u[0] - v[0]).map((s) => s[1]);
    return {
      game: "order",
      payload: { items: opts(shuffle(rng, sorted)), dir: "asc" },
      correctId: sorted.join(","),
      options: opts([sorted.join(","), [...sorted].reverse().join(","), [...sorted.slice(1), sorted[0]!].join(",")]),
      prompt: "orderSums",
      vars: {},
    };
  }
  if (kind === "type") {
    return add
      ? keypadAsk(rng, c, "factType", {}, `${sumLabel} = ?`, { maxLen: 2, spread: 3 })
      : keypadAsk(rng, x, "factType", {}, `${diffLabel} = ?`, { maxLen: 2, spread: 3 });
  }
  if (kind === "pick") {
    return add
      ? pickAsk(rng, c, near(rng, c, 3, 0, [c + 1, c - 1, x, y]), "factPick", {}, text(sumLabel))
      : pickAsk(rng, x, near(rng, x, 3, 0, [x + 1, x - 1, c, y]), "factPick", {}, text(diffLabel));
  }
  if (kind === "missing") {
    const form = add ? ri(rng, 0, 1) : 2;
    if (form === 0) return keypadAsk(rng, y, "factMissing", {}, `${x} + ? = ${c}`, { maxLen: 2, spread: 3 });
    if (form === 1) return keypadAsk(rng, x, "factMissing", {}, `? + ${y} = ${c}`, { maxLen: 2, spread: 3 });
    return keypadAsk(rng, y, "factMissing", {}, `${c} − ? = ${x}`, { maxLen: 2, spread: 3 });
  }
  const a = x === y ? x + 1 : x;
  const b = y;
  const total = a + b;
  if (kind === "related") {
    const given = add ? `${a} + ${b} = ${total}` : `${total} − ${b} = ${a}`;
    const right = add ? `${total} − ${a} = ${b}` : `${a} + ${b} = ${total}`;
    const wrong = add
      ? [`${a} − ${b} = ${total}`, `${b} + ${total} = ${a}`, `${total} − ${a} = ${a}`]
      : [`${b} − ${total} = ${a}`, `${a} + ${total} = ${b}`, `${total} + ${b} = ${a}`];
    return pickAsk(rng, right, labelsOf(right, wrong), "factRelated", { given });
  }
  // family
  const good = [`${a} + ${b} = ${total}`, `${b} + ${a} = ${total}`, `${total} − ${a} = ${b}`, `${total} − ${b} = ${a}`];
  const bad = [`${a} − ${b} = ${total}`, `${total} − ${a} = ${a}`, `${b} + ${total} = ${a}`, `${a} + ${b} = ${total + 1}`];
  const items = [...good, ...shuffle(rng, bad).slice(0, 3)].map((s) => ({ id: s, label: s }));
  return catchRound(rng, "§op.o.family", items, good, "factFamily", { a, b, c: total });
}

// ---------------------------------------------------------------- swapping, grouping, inverses

function swap(rng: Rng, l: Level, kind: "add" | "mul" | "same" | "inverse" | "check", ops: ("+" | "−" | "×" | "÷")[]): Ask {
  const big = l.lv <= 2 ? 20 : l.lv <= 3 ? 99 : 999;
  if (kind === "add") {
    const a = ri(rng, 2, byTier(l.tier, 9, 15, big));
    const b = ri(rng, 2, byTier(l.tier, 9, 15, big));
    return keypadAsk(rng, b, "swapAdd", {}, `${a} + ${b} = ? + ${a}`, { maxLen: 3, spread: 3 });
  }
  if (kind === "mul") {
    const a = ri(rng, 2, 9);
    const b = ri(rng, 2, byTier(l.tier, 9, 10, 12));
    return keypadAsk(rng, b, "swapMul", {}, `${a} × ${b} = ? × ${a}`, { maxLen: 3, spread: 3 });
  }
  if (kind === "same") {
    const o = pick(rng, ops);
    let a = ri(rng, 3, byTier(l.tier, 12, 20, 60));
    let b = ri(rng, 2, a - 1);
    if (o === "÷") { b = ri(rng, 2, 9); a = b * ri(rng, 2, 9); }
    const same = o === "+" || o === "×";
    const ask = pickAsk(rng, same ? "§op.same" : "§op.different", [same ? "§op.different" : "§op.same"], "swapSame", { x: `${a} ${o} ${b}`, y: `${b} ${o} ${a}` });
    // F-2026-12-18-0604: answering "the same" to a division reads it as order-free like × and +.
    return o === "÷" ? tagWrong(ask, [["§op.same", "order-ignored"]]) : ask;
  }
  const b = ri(rng, 2, big);
  const a = ri(rng, 2, big);
  const c = a + b;
  if (kind === "inverse") {
    const right = `${a} + ${b} = ${c}`;
    return pickAsk(rng, right, labelsOf(right, [`${a} + ${c} = ${b}`, `${c} + ${b} = ${a}`, `${a} − ${b} = ${c}`]), "swapInverse", { x: `${c} − ${b} = ${a}` });
  }
  // F-2026-12-18-0604: checking by taking the two numbers apart (subtracting) instead of adding them back together.
  return tagWrong(keypadAsk(rng, c, "swapCheck", { c, b, a }, `${a} + ${b} = ?`, { maxLen: 4, spread: 10 }), [[Math.abs(a - b), "check-subtracted"]]);
}

// ---------------------------------------------------------------- mental: tens, ones and jumps

function mental(rng: Rng, l: Level, kind: "tens" | "addTo" | "jump" | "jumpMid", op: "add" | "sub" | "both"): Ask {
  const add = op === "add" || (op === "both" && rng() < 0.5);
  const sign = add ? "+" : "−";
  const wide = l.lv >= 3;
  if (kind === "tens") {
    const unit = wide ? 100 : 10;
    const top = wide ? 9 : byTier(l.tier, 5, 7, 9);
    const a = unit * ri(rng, 2, top + (add ? 0 : 1));
    const b = unit * ri(rng, 1, add ? Math.max(1, 10 - a / unit) : a / unit - 1 || 1);
    const c = add ? a + b : a - b;
    return keypadAsk(rng, c, "mentalTens", {}, `${a} ${sign} ${b} = ?`, { maxLen: 4, spread: 3 });
  }
  if (kind === "addTo") {
    const t = ri(rng, 1, byTier(l.tier, 5, 7, 9));
    const o = ri(rng, 0, 4);
    const a = t * 10 + o;
    const useTens = l.lv >= 2 && rng() < 0.5;
    const b = useTens ? 10 * ri(rng, 1, 4) : ri(rng, 1, byTier(l.tier, 4, 5, 9));
    const sub = !add && a > b;
    const c = sub ? a - b : a + b;
    return keypadAsk(rng, c, "mentalAddTo", {}, `${a} ${sub ? "−" : "+"} ${b} = ?`, { maxLen: 3, spread: 3 });
  }
  const a = ri(rng, 21, 69);
  const bt = ri(rng, 1, add ? Math.min(3, Math.floor((99 - a) / 10) - 1 || 1) : Math.min(3, Math.floor(a / 10) - 1 || 1));
  const bo = ri(rng, 1, 9);
  const b = bt * 10 + bo;
  const goodSub = !add && a > b;
  const useAdd = add || !goodSub;
  const c = useAdd ? a + b : a - b;
  const s = useAdd ? "+" : "−";
  if (kind === "jump") return keypadAsk(rng, c, "mentalJump", {}, `${a} ${s} ${b} = ?`, { maxLen: 3, spread: 5 });
  const mid = useAdd ? a + bt * 10 : a - bt * 10;
  return pickAsk(rng, mid, near(rng, mid, 3, 0, [mid + 10, mid - 10, a + bo, c], 4), "mentalMid", { a, b, s });
}

// ---------------------------------------------------------------- column methods

function pickDecimal(rng: Rng, places: number, hi: number): number {
  return clean(ri(rng, 10 ** (places - 1) + 1, hi * 10 ** places) / 10 ** places);
}

function column(rng: Rng, l: Level, kind: "add" | "sub" | "carry" | "trade" | "zeros" | "error" | "estimate" | "several" | "decimal" | "blocks"): Ask {
  const d = colDigits(l);
  if (kind === "add") {
    const a = digits(rng, d);
    const b = digits(rng, d);
    return tagWrong(keypadAsk(rng, a + b, "colAdd", {}, `${a} + ${b} = ?`, { maxLen: 8, spread: 10 }), [[sumNoCarry(a, b), "forgot-carry"]]);
  }
  if (kind === "sub") {
    let a = digits(rng, d);
    let b = digits(rng, d);
    if (a < b) [a, b] = [b, a];
    if (a === b) a += 1;
    return tagWrong(keypadAsk(rng, a - b, "colSub", {}, `${a} − ${b} = ?`, { maxLen: 8, spread: 10 }), [[diffSmallFromLarge(a, b), "smaller-from-larger"]]);
  }
  if (kind === "carry") {
    const a = digits(rng, d);
    let b = digits(rng, d);
    const wantCarry = rng() < 0.5;
    for (let g = 0; g < 80 && ((a % 10) + (b % 10) >= 10) !== wantCarry; g++) b = digits(rng, d);
    const carry = (a % 10) + (b % 10) >= 10 ? 1 : 0;
    return pickAsk(rng, carry, [0, 1, 2].filter((v) => v !== carry), "colCarry", { a, b });
  }
  if (kind === "trade") {
    let a = digits(rng, d);
    let b = digits(rng, d);
    const want = rng() < 0.5;
    for (let g = 0; g < 80 && ((a % 10 < b % 10) !== want || a <= b); g++) { a = digits(rng, d); b = digits(rng, d); }
    if (a <= b) [a, b] = [b + 1, a];
    return pickAsk(rng, a % 10 < b % 10 ? "§op.yes" : "§op.no", [a % 10 < b % 10 ? "§op.no" : "§op.yes"], "colTrade", { a, b });
  }
  if (kind === "zeros") {
    const dd = Math.max(3, d);
    const lead = ri(rng, 2, 9);
    // The tens digit of `a` is 0 and the ones digit of `b` is larger than `a`'s (so `a` ends 0-8): the ones cannot be
    // taken away without trading across the zero (F-2026-12-18-0203; 507 − 243 would need no trade at all).
    const a = lead * 10 ** (dd - 1) + (rng() < 0.5 ? 0 : ri(rng, 1, 8));
    const lo = 10 ** (dd - 2) + 7;
    let b = ri(rng, lo, a - 1);
    for (let g = 0; g < 60 && b % 10 <= a % 10; g++) b = ri(rng, lo, a - 1);
    if (b % 10 <= a % 10) b = a - (a % 10) - 1; // ends in 9, still above `lo` and below `a`
    return tagWrong(keypadAsk(rng, a - b, "colZeros", {}, `${a} − ${b} = ?`, { maxLen: 8, spread: 100 }), [[diffSmallFromLarge(a, b), "smaller-from-larger"]]);
  }
  if (kind === "error") {
    const lines: { text: string; slip: boolean }[] = [];
    const slipAt = ri(rng, 0, 2);
    const draw = (): { a: number; b: number; add: boolean } => {
      const a = digits(rng, Math.max(3, d));
      let b = digits(rng, Math.max(2, d - 1));
      const add = rng() < 0.5;
      if (!add && b >= a) b = a - 1;
      return { a, b, add };
    };
    for (let i = 0; i < 3; i++) {
      let { a, b, add } = draw();
      let r = add ? a + b : a - b;
      if (i === slipAt) {
        // Size-visible line: plant only a real named slip (forgot-carry / smaller-from-larger) a child could believe: never a
        // sum below an addend, a difference above the minuend or below 0, and never one that changes the answer's length.
        const named = (): number => (add ? sumNoCarry(a, b) : diffSmallFromLarge(a, b));
        const believable = (): boolean => {
          const right = add ? a + b : a - b;
          const slip = named();
          return slip !== right && String(slip).length === String(right).length && keepPlausible(add ? "+" : "−", a, b, [slip]).length > 0;
        };
        for (let g = 0; g < 200 && !believable(); g++) ({ a, b, add } = draw());
        if (!believable()) [a, b, add] = [345, 27, true];
        r = named();
      }
      lines.push({ text: `${a} ${add ? "+" : "−"} ${b} = ${r}`, slip: i === slipAt });
    }
    const labels = lines.map((x) => x.text);
    return pickAsk(rng, lines[slipAt]!.text, labels.filter((_, i) => i !== slipAt), "colError", {});
  }
  if (kind === "estimate") {
    const a = digits(rng, d);
    const b = digits(rng, d);
    const add = rng() < 0.5 || a <= b;
    const exact = add ? a + b : a - b;
    const unit = 10 ** (String(exact).length - 1);
    const wrong = [exact + unit, exact - unit, exact + 2 * unit].filter((v) => v > 0);
    return pickAsk(rng, exact, wrong.slice(0, 3), "colEstimate", { x: `${a} ${add ? "+" : "−"} ${b}` });
  }
  if (kind === "several") {
    const count = byTier(l.tier, 3, 3, 4);
    const nums = Array.from({ length: count }, () => ri(rng, 11, 79));
    return keypadAsk(rng, nums.reduce((s, v) => s + v, 0), "colSeveral", {}, `${nums.join(" + ")} = ?`, { maxLen: 4, spread: 10 });
  }
  if (kind === "decimal") {
    const places = l.lv <= 4 ? 1 : l.tier >= 2 ? 2 : 1;
    const a = pickDecimal(rng, places, byTier(l.tier, 20, 60, 99));
    const b = pickDecimal(rng, rng() < 0.5 ? places : Math.max(1, places - 1), byTier(l.tier, 9, 30, 90));
    const add = rng() < 0.5 || a <= b;
    const r = clean(add ? a + b : a - b);
    return keypadAsk(rng, r, "colDecimal", {}, `${fixed(a, places)} ${add ? "+" : "−"} ${fixed(b, places)} = ?`, { maxLen: 8, places, spread: 3 });
  }
  // blocks: a base-ten picture of one number, add another
  const h = ri(rng, 1, 4);
  const t = ri(rng, 1, 7);
  const o = ri(rng, 1, 8);
  const a = h * 100 + t * 10 + o;
  const b = ri(rng, 12, 150);
  return pickAsk(rng, a + b, near(rng, a + b, 3, 1, [a + b + 10, a + b - 10, a + b + 100, a + b - 100], 5), "colBlocks", { a, b }, { kind: "blocks", th: 0, h, t, o });
}

// ---------------------------------------------------------------- equal groups, arrays, sharing

const SHARE_WORDS = ["§op.sg.s0", "§op.sg.s1", "§op.sg.s2", "§op.sg.s3"];
const GROUP_WORDS = ["§op.sg.g0", "§op.sg.g1", "§op.sg.g2", "§op.sg.g3"];

function group(rng: Rng, l: Level, kind: "sentence" | "total" | "array" | "shareGroup" | "fair" | "fairNot" | "skip"): Ask {
  const e = pick(rng, THINGS);
  const maxG = l.lv <= 1 ? 5 : 8;
  const g = ri(rng, 2, byTier(l.tier, 4, maxG, maxG));
  const s = ri(rng, 2, byTier(l.tier, 5, 6, 8));
  if (kind === "sentence") {
    const right = `${g} × ${s}`;
    return pickAsk(rng, right, labelsOf(right, [`${g} + ${s}`, `${s} × ${s}`, `${g} × ${g}`, `${g + s} × ${s}`]), "groupSentence", { g, s }, text(Array.from({ length: g }, () => rep(e, s)).join("  |  ")));
  }
  if (kind === "total") return keypadAsk(rng, g * s, "groupTotal", { g, s, e }, `${g} × ${s} = ?`, { maxLen: 3, spread: 3 });
  if (kind === "array") {
    const right = `${g} × ${s}`;
    return pickAsk(rng, right, labelsOf(right, [`${g} + ${s}`, `${s} × ${g + 1}`, `${g} × ${s + 1}`, `${s + 1} × ${g}`]), "groupArray", { g, s }, text(Array.from({ length: g }, () => rep(e, s)).join("\n")));
  }
  if (kind === "shareGroup") {
    const items = shuffle(rng, [...shuffle(rng, SHARE_WORDS).slice(0, 2), ...shuffle(rng, GROUP_WORDS).slice(0, 2)]).map((w) => ({ id: w.slice(3), label: w }));
    return sortRound(items, [{ id: "sg.s", label: "§op.share", icon: "🍰" }, { id: "sg.g", label: "§op.groupWord", icon: "📦" }], (id) => (id.startsWith("op.sg.s") ? "sg.s" : "sg.g"), "groupShareSort");
  }
  if (kind === "fair") {
    const people = ri(rng, 2, 3);
    const each = ri(rng, 2, byTier(l.tier, 4, 6, 8));
    return pickAsk(rng, each, near(rng, each, 3, 1, [each + 1, each - 1, people]), "groupFair", { n: people * each, p: people, e }, text(rep(e, people * each)));
  }
  if (kind === "fairNot") {
    const people = 3;
    const each = ri(rng, 2, 5);
    const fair = rng() < 0.5;
    const parts = [each, each, fair ? each : each - 1];
    return pickAsk(rng, fair ? "§op.fair" : "§op.notFair", [fair ? "§op.notFair" : "§op.fair"], "groupFairNot", { parts: shuffle(rng, parts).join(", "), p: people });
  }
  const step = pick(rng, l.lv <= 1 ? [2, 5, 10] : [2, 3, 4, 5, 10]);
  const start = ri(rng, 1, 3);
  const seq = Array.from({ length: 4 }, (_, i) => step * (start + i));
  return keypadAsk(rng, step * (start + 4), "groupSkip", { k: step }, `${seq.join(", ")}, ?`, { maxLen: 3, spread: step });
}

// ---------------------------------------------------------------- times tables

/**
 * F-2026-12-18-0403: the two slips a child makes on a times fact a x b = c: adding the factors (a + b), and counting
 * one group too many or too few (c + a, c - a). Only tags; the right answer is untouched. A value that repeats the
 * sum is dropped so each answer carries one tag.
 */
function tableSlips(a: number, b: number): [number, string][] {
  const c = a * b;
  const slips: [number, string][] = [[a + b, "added-instead"]];
  for (const v of [c + a, c - a]) if (!slips.some(([n]) => n === v)) slips.push([v, "one-group-off"]);
  return slips;
}

/** F-2026-12-18-0603: the slips on a missing factor or a quotient b with a x b = c: c - a (the factor taken away, `first`), and b one more or one less. */
function tableGapSlips(a: number, b: number, first: "added-instead" | "subtracted-instead"): [number, string][] {
  const slips: [number, string][] = [[a * b - a, first]];
  for (const v of [b + 1, b - 1]) if (!slips.some(([n]) => n === v)) slips.push([v, "one-group-off"]);
  return slips;
}

function table(rng: Rng, l: Level, kind: "type" | "gap" | "divide" | "pick" | "hop" | "zeroOne" | "duel" | "catch" | "skip", tables?: number[]): Ask {
  const pool = tables ?? (l.lv <= 2 ? [2, 5, 10] : l.lv === 3 ? [3, 4, 6, 7, 8, 9] : [6, 7, 8, 9, 11, 12]);
  const a = pick(rng, pool);
  const topB = pool.some((t) => t >= 11) ? 12 : 10;
  const b = ri(rng, 2, topB);
  const c = a * b;
  if (kind === "type") return tagWrong(rng() < 0.5 ? keypadAsk(rng, c, "tableType", {}, `${a} × ${b} = ?`, { maxLen: 3, spread: a }) : keypadAsk(rng, c, "tableType", {}, `${b} × ${a} = ?`, { maxLen: 3, spread: a }), tableSlips(a, b));
  // F-2026-12-18-0603: a missing factor read as a + ? = c gives c - a; a division read as a take-away gives c - a too.
  if (kind === "gap") return tagWrong(keypadAsk(rng, b, "tableGap", {}, rng() < 0.5 ? `${a} × ? = ${c}` : `? × ${a} = ${c}`, { maxLen: 3, spread: 2 }), tableGapSlips(a, b, "added-instead"));
  if (kind === "divide") return tagWrong(keypadAsk(rng, b, "tableDivide", {}, `${c} ÷ ${a} = ?`, { maxLen: 3, spread: 2 }), tableGapSlips(a, b, "subtracted-instead"));
  if (kind === "pick") return tagWrong(pickAsk(rng, c, near(rng, c, 3, 1, [c + a, c - a, a * (b + 1), a * (b - 1)], a), "tablePick", {}, text(`${a} × ${b}`)), tableSlips(a, b));
  if (kind === "hop") {
    const ticks = Array.from({ length: topB + 1 }, (_, i) => ({ id: String(a * i), label: String(a * i) }));
    return { game: "hop", payload: { ticks, start: 0 }, correctId: String(c), options: opts(ticks.map((t) => t.id)), prompt: "tableHop", vars: { a, b } };
  }
  if (kind === "zeroOne") {
    const n = ri(rng, 2, byTier(l.tier, 9, 20, 99));
    const forms: [string, number][] = [[`${n} × 0 = ?`, 0], [`0 × ${n} = ?`, 0], [`${n} × 1 = ?`, n], [`1 × ${n} = ?`, n], [`${n} ÷ 1 = ?`, n], [`0 ÷ ${n} = ?`, 0]];
    const [expr, ans] = pick(rng, forms);
    // F-2026-12-18-0603: n x 0 and 0 / n read as "zero changes nothing" give n; n x 1 read as an addition gives n + 1, and as
    // the zero rule gives 0. A slip equal to the right answer is skipped by tagWrong.
    // F-2026-12-18-1104: n / 1 read as "dividing by a number gives 1" (like n / n) gives 1.
    const slips: [number, string][] = ans === 0 ? [[n, "zero-as-identity"]] : expr.includes("÷") ? [[1, "one-as-quotient"]] : [[n + 1, "added-instead"], [0, "one-as-zero"]];
    return tagWrong(keypadAsk(rng, ans, "tableZeroOne", {}, expr, { maxLen: 3, spread: 3 }), slips);
  }
  if (kind === "duel") {
    const [a2, b2] = [pick(rng, pool), ri(rng, 2, topB)];
    const c2 = a2 * b2;
    const win = c > c2 ? "a" : c < c2 ? "b" : "eq";
    return { game: "duel", payload: { a: { label: `${a} × ${b}` }, b: { label: `${a2} × ${b2}` }, ask: "bigger", allowEqual: true }, correctId: win, options: opts(["a", "b", "eq"]), prompt: "tableDuel", vars: {} };
  }
  if (kind === "catch") {
    const goodCount = 4;
    const good = new Set<number>();
    while (good.size < goodCount) good.add(a * ri(rng, 2, topB));
    const bad = new Set<number>();
    while (bad.size < 5) { const v = ri(rng, 4, a * topB); if (v % a !== 0) bad.add(v); }
    return catchRound(rng, "§op.o.multiple", [...good, ...bad].map((v) => ({ id: String(v), label: String(v) })), [...good].map(String), "tableCatch", { a });
  }
  const start = ri(rng, 1, 3);
  const seq = Array.from({ length: 4 }, (_, i) => a * (start + i));
  return keypadAsk(rng, a * (start + 4), "tableSkip", { a }, `${seq.join(", ")}, ?`, { maxLen: 4, spread: a });
}

// ---------------------------------------------------------------- multi-digit multiplication

function partsOf(n: number): number[] {
  const s = String(n);
  return s.split("").map((ch, i) => Number(ch) * 10 ** (s.length - 1 - i)).filter((v) => v > 0);
}

function mult(rng: Rng, l: Level, kind: "tens" | "calc" | "partials" | "partialWhy" | "decimal" | "decScale" | "area" | "money", da?: number, db?: number): Ask {
  const dA = Math.max(2, (da ?? (l.lv <= 3 ? 2 : 3)) - (l.tier === 1 && (da ?? 2) >= 3 ? 1 : 0));
  const dB = db ?? 1;
  if (kind === "tens") {
    const m = pick(rng, l.lv <= 3 ? [10, 20, 30, 40, 50, 100] : [10, 100, 1000, 20, 30, 200]);
    const n = ri(rng, 2, byTier(l.tier, 9, 25, 99));
    // F-2026-12-18-1105: one zero of the multiple of ten lost (3 x 40 = 12), or one zero added too many (3 x 40 = 1200).
    return tagWrong(keypadAsk(rng, n * m, "multTens", {}, `${n} × ${m} = ?`, { maxLen: 6, spread: m }), [[(n * m) / 10, "dropped-zero"], [n * m * 10, "extra-zero"]]);
  }
  if (kind === "calc") {
    const a = digits(rng, dA);
    const b = dB === 1 ? ri(rng, 2, 9) : digits(rng, dB);
    // F-2026-12-18-0602: with a two-digit multiplier, leaving out the tens partial product (a × the tens of b) gives
    // a × the ones digit alone. A ones digit of 0 makes that 0, which no child would write, so no slip is named then.
    const slip: [number, string][] = dB >= 2 && b % 10 !== 0 ? [[a * (b % 10), "missing-tens-partial"]] : [];
    // F-2026-12-18-1105: two digits by one digit, ones x b = 10c + r. Leaving the carry c out gives (tens x b) tens and r; adding c
    // to the tens digit before multiplying gives (tens + c) x b tens and r. With no carry (c = 0) both equal the right answer.
    if (dB === 1 && dA === 2) {
      const [t, o] = [Math.floor(a / 10), a % 10];
      const [c, r] = [Math.floor((o * b) / 10), (o * b) % 10];
      slip.push([t * b * 10 + r, "forgot-carry"], [(t + c) * b * 10 + r, "carry-added-before-multiplying"]);
    }
    return tagWrong(keypadAsk(rng, a * b, "multCalc", {}, `${a} × ${b} = ?`, { maxLen: 8, spread: Math.max(10, b) }), slip);
  }
  if (kind === "partials") {
    const a = digitsNz(rng, dA);
    const b = dB === 1 ? ri(rng, 2, 9) : digitsNz(rng, 2);
    const bp = partsOf(b);
    const rightParts = (dB === 1 ? partsOf(a).map((p) => p * b) : bp.map((p) => p * a));
    const right = rightParts.join(" + ");
    const shifted = (dB === 1 ? partsOf(a).map((p) => (p >= 10 ? p / 10 : p) * b) : bp.map((p) => (p >= 10 ? p / 10 : p) * a)).join(" + ");
    const swapped = [...rightParts].reverse().map((v, i) => (i === 0 ? v : Math.round(v / 10) || 1)).join(" + ");
    const single = String(a * b);
    // F-2026-12-18-0602: the three decoys a child falls for are named. A decoy that repeats an earlier one (or the right
    // answer) is dropped, so each answer carries one tag; the earlier slip in this order wins.
    const slips: [string, string][] = [];
    for (const [value, tag] of [[shifted, "no-place-shift"], [single, "one-product-only"], [swapped, "parts-swapped"]] as const) {
      if (value !== right && !slips.some(([v]) => v === value)) slips.push([value, tag]);
    }
    return tagWrong(pickAsk(rng, right, labelsOf(right, [shifted, swapped, single, rightParts.map((v) => v + 1).join(" + ")]), "multPartials", { x: `${a} × ${b}` }), slips);
  }
  if (kind === "partialWhy") {
    const a = digitsNz(rng, 2);
    const b = digitsNz(rng, 2);
    const bo = b % 10 || 3;
    const bt = b - (b % 10) || 10;
    const which = rng() < 0.5;
    const value = which ? a * bo : a * bt;
    const right = which ? `${a} × ${bo}` : `${a} × ${bt}`;
    return pickAsk(rng, right, labelsOf(right, [which ? `${a} × ${bt}` : `${a} × ${bo}`, `${a % 10 || 2} × ${which ? bo : bt}`, `${a} + ${which ? bo : bt}`]), "multPartialWhy", { a, b, v: value });
  }
  if (kind === "decimal") {
    const places = l.tier >= 3 && l.lv >= 5 ? 2 : 1;
    const a = pickDecimal(rng, places, byTier(l.tier, 9, 20, 40));
    const n = ri(rng, 2, 9);
    return keypadAsk(rng, clean(a * n), "multDecimal", {}, `${fixed(a, places)} × ${n} = ?`, { maxLen: 8, places, spread: 4 });
  }
  if (kind === "decScale" || kind === "area") {
    const pa = 1;
    const pb = l.tier >= 3 ? 2 : 1;
    const A = ri(rng, 2, 9);
    const B = pb === 1 ? ri(rng, 2, 9) : ri(rng, 11, 49);
    const a = A / 10 ** pa;
    const b = B / 10 ** pb;
    const res = (A * B) / 10 ** (pa + pb);
    const places = pa + pb;
    return keypadAsk(rng, clean(res), kind === "area" ? "multArea" : "multScale", { a: fixed(a, pa), b: fixed(b, pb) }, `${fixed(a, pa)} × ${fixed(b, pb)} = ?`, { maxLen: 8, places, spread: 3 });
  }
  const each = ri(rng, 150, 995) / 100;
  const qty = ri(rng, 2, 9);
  return keypadAsk(rng, clean(each * qty), "multMoney", { qty, each: `$${fixed(each, 2)}` }, `${fixed(each, 2)} × ${qty} = ?`, { maxLen: 8, places: 2, spread: 3 });
}

// ---------------------------------------------------------------- division

function divide(rng: Rng, l: Level, kind: "exact" | "quot" | "rem" | "withRem" | "action" | "chunk" | "decimal" | "equalQuot" | "fit"): Ask {
  const qDigits = l.lv <= 3 ? 2 : l.lv === 4 ? 3 : 3;
  const d = ri(rng, 2, 9);
  if (kind === "exact") {
    const q = digits(rng, Math.max(2, qDigits - (l.tier === 1 ? 1 : 0)));
    // F-2026-12-18-0604: a quotient with a zero in it (305, 40) is often typed without the zero (35, 4).
    const noZero = Number(String(q).replace(/0/g, ""));
    return tagWrong(keypadAsk(rng, q, "divExact", {}, `${q * d} ÷ ${d} = ?`, { maxLen: 5, spread: 10 }), String(q).includes("0") && noZero > 0 ? [[noZero, "dropped-zero"]] : []);
  }
  const q = ri(rng, 2, byTier(l.tier, 9, 20, 99));
  const r = ri(rng, 1, d - 1);
  const n = q * d + r;
  // F-2026-12-18-0404: the quotient question offers the leftover as the answer and one group too many (rounding up);
  // the leftover question offers d - r. A value that repeats an earlier slip is dropped so each answer carries one tag.
  if (kind === "quot") return tagWrong(keypadAsk(rng, q, "divQuot", {}, `${n} ÷ ${d} = ?`, { maxLen: 4, spread: 3 }), [[r, "remainder-as-answer"], ...(q + 1 !== r ? [[q + 1, "rounded-up"] as [number, string]] : [])]);
  if (kind === "rem") return tagWrong(keypadAsk(rng, r, "divRem", { n, d }, `${n} ÷ ${d}, R ?`, { maxLen: 2, spread: 2 }), [[d - r, "d-r"]]);
  if (kind === "withRem") {
    const right = `${q} R ${r}`;
    const wrong = [`${q} R ${d - r > 0 && d - r !== r ? d - r : r + 1}`, `${q + 1} R ${r}`, `${q - 1 > 0 ? q - 1 : q + 2} R ${r}`, `${q} R ${r + d}`];
    return pickAsk(rng, right, labelsOf(right, wrong), "divWithRem", { n, d });
  }
  if (kind === "action") {
    const form = ri(rng, 0, 2);
    const seats = ri(rng, 3, 9);
    const people = seats * ri(rng, 2, 9) + ri(rng, 1, seats - 1);
    const full = Math.floor(people / seats);
    if (form === 0) return pickAsk(rng, "§op.roundUp", ["§op.ignore", "§op.shareIt"], "divActUp", { n: people, d: seats });
    if (form === 1) return pickAsk(rng, "§op.ignore", ["§op.roundUp", "§op.shareIt"], "divActDown", { n: people, d: seats, q: full });
    return pickAsk(rng, "§op.shareIt", ["§op.roundUp", "§op.ignore"], "divActShare", { n: ri(rng, 2, 4) * 2 + 1, d: 2 });
  }
  if (kind === "chunk") {
    const dd = ri(rng, 11, byTier(l.tier, 15, 25, 35));
    const qq = ri(rng, 11, byTier(l.tier, 30, 60, 99));
    return keypadAsk(rng, qq, "divChunk", {}, `${dd * qq} ÷ ${dd} = ?`, { maxLen: 4, spread: 5 });
  }
  if (kind === "decimal") {
    const places = l.tier >= 3 ? 2 : 1;
    const res = clean(ri(rng, 12, 99) / 10 ** places);
    const dd = ri(rng, 2, 9);
    return keypadAsk(rng, res, "divDecimal", {}, `${fixed(clean(res * dd), places)} ÷ ${dd} = ?`, { maxLen: 7, places, spread: 3 });
  }
  if (kind === "equalQuot") {
    const bb = ri(rng, 2, 9);
    const aa = bb * ri(rng, 2, 9);
    const k = pick(rng, [2, 3, 5, 10]);
    const right = `${aa * k} ÷ ${bb * k}`;
    return pickAsk(rng, right, labelsOf(right, [`${aa * k} ÷ ${bb}`, `${aa} ÷ ${bb * k}`, `${aa + k} ÷ ${bb + k}`]), "divEqual", { a: aa, b: bb });
  }
  const unit = pick(rng, [0.5, 0.25, 0.2, 0.1]);
  const count = ri(rng, 3, byTier(l.tier, 8, 12, 20));
  const total = clean(unit * count);
  const places = unit === 0.25 ? 2 : 1;
  return keypadAsk(rng, count, "divFit", { u: fixed(unit, places) }, `${fixed(total, places)} ÷ ${fixed(unit, places)} = ?`, { maxLen: 3, spread: 3 });
}

// ---------------------------------------------------------------- order of operations

interface Shape {
  text: string;
  value: number;
  /** The first step, then the other neighbouring steps, as text. */
  steps: string[];
  /** What forgetting the order gives (adding before times, or the brackets left out), when different. */
  naive: number;
  /** F-2026-12-18-0702: the brackets were left out. Without it the naive value is "add-first" (plain and bracket-shaped alike). */
  slip?: "brackets-ignored";
}

function shape(rng: Rng, l: Level, mode: "plain" | "brackets" | "pow" | "neg"): Shape {
  const hi = byTier(l.tier, 6, 9, 12);
  const a = ri(rng, 2, hi + 3);
  const b = ri(rng, 2, hi);
  const c = ri(rng, 2, hi);
  if (mode === "plain") {
    switch (ri(rng, 0, 3)) {
      case 0: return { text: `${a} + ${b} × ${c}`, value: a + b * c, steps: [`${b} × ${c}`, `${a} + ${b}`], naive: (a + b) * c };
      case 1: return { text: `${a} × ${b} + ${c}`, value: a * b + c, steps: [`${a} × ${b}`, `${b} + ${c}`], naive: a * (b + c) };
      case 2: { const x = b * c + ri(rng, 0, 9); return { text: `${x} − ${b} × ${c}`, value: x - b * c, steps: [`${b} × ${c}`, `${x} − ${b}`], naive: (x - b) * c }; }
      default: return { text: `${b * c} ÷ ${c} + ${a}`, value: b + a, steps: [`${b * c} ÷ ${c}`, `${c} + ${a}`], naive: (b * c) / (c + a) };
    }
  }
  if (mode === "brackets") {
    switch (ri(rng, 0, 3)) {
      case 0: return { text: `(${a} + ${b}) × ${c}`, value: (a + b) * c, steps: [`${a} + ${b}`, `${b} × ${c}`], naive: a + b * c, slip: "brackets-ignored" };
      case 1: return { text: `${a} × (${b} + ${c})`, value: a * (b + c), steps: [`${b} + ${c}`, `${a} × ${b}`], naive: a * b + c, slip: "brackets-ignored" };
      case 2: { const x = a + b + ri(rng, 1, 5); return { text: `(${x} − ${a}) × ${c}`, value: (x - a) * c, steps: [`${x} − ${a}`, `${a} × ${c}`], naive: x - a * c, slip: "brackets-ignored" }; }
      default: return { text: `${a} + (${b} × ${c})`, value: a + b * c, steps: [`${b} × ${c}`, `${a} + ${b}`], naive: (a + b) * c };
    }
  }
  if (mode === "pow") {
    const s = ri(rng, 2, 4);
    switch (ri(rng, 0, 3)) {
      case 0: return { text: `${a} + ${s}${sup(2)}`, value: a + s * s, steps: [`${s}${sup(2)}`, `${a} + ${s}`], naive: (a + s) ** 2 };
      case 1: return { text: `(${a} + ${s})${sup(2)}`, value: (a + s) ** 2, steps: [`${a} + ${s}`, `${s}${sup(2)}`], naive: a + s * s };
      case 2: return { text: `${b} × ${s}${sup(2)}`, value: b * s * s, steps: [`${s}${sup(2)}`, `${b} × ${s}`], naive: (b * s) ** 2 };
      default: return { text: `${a} + √${s * s}`, value: a + s, steps: [`√${s * s}`, `${a} + ${s * s}`], naive: Math.sqrt(a + s * s) };
    }
  }
  switch (ri(rng, 0, 3)) {
    case 0: return { text: `−${a} + ${b} × ${c}`, value: -a + b * c, steps: [`${b} × ${c}`, `−${a} + ${b}`], naive: (-a + b) * c };
    case 1: return { text: `${a} − ${b} × ${c}`, value: a - b * c, steps: [`${b} × ${c}`, `${a} − ${b}`], naive: (a - b) * c };
    case 2: return { text: `(−${a} + ${b}) × ${c}`, value: (-a + b) * c, steps: [`−${a} + ${b}`, `${b} × ${c}`], naive: -a + b * c };
    default: return { text: `${a} × (−${b}) + ${c}`, value: a * -b + c, steps: [`${a} × (−${b})`, `(−${b}) + ${c}`], naive: a * (-b + c) };
  }
}

function orderOps(rng: Rng, l: Level, kind: "eval" | "which" | "mia" | "bracket", modeIn: "plain" | "brackets" | "pow" | "neg" | "any"): Ask {
  const mode = modeIn === "any" ? pick(rng, l.lv <= 3 ? (["plain", "brackets"] as const) : l.lv <= 4 ? (["plain", "brackets"] as const) : (["plain", "brackets", "pow"] as const)) : modeIn;
  const s = shape(rng, l, mode);
  const neg = mode === "neg";
  // F-2026-12-18-0702: only the plain and bracket shapes name their slip (the power and negative shapes have none yet).
  const slip = mode === "plain" || mode === "brackets" ? (s.slip ?? "add-first") : undefined;
  if (kind === "eval") {
    const slips: [number, string][] = slip !== undefined && Number.isInteger(s.naive) ? [[s.naive, slip]] : [];
    return tagWrong(keypadAsk(rng, s.value, "orderEval", {}, `${s.text} = ?`, { maxLen: 6, neg, spread: 5 }), slips);
  }
  if (kind === "which") {
    const first = s.steps[0]!;
    // The step beside the first one is what a child works out when they miss the order or skip the brackets.
    return tagWrong(pickAsk(rng, first, labelsOf(first, s.steps.slice(1)), "orderWhich", { x: s.text }), slip !== undefined && s.steps[1] !== undefined ? [[s.steps[1], slip]] : []);
  }
  if (kind === "mia") {
    const honest = rng() < 0.5 || s.naive === s.value || !Number.isFinite(s.naive) || !Number.isInteger(s.naive);
    const shown = honest ? s.value : s.naive;
    // Saying "yes" to the value the wrong order gives is the slip.
    return tagWrong(pickAsk(rng, honest ? "§op.yes" : "§op.no", [honest ? "§op.no" : "§op.yes"], "orderMia", { x: s.text, v: String(shown).replace("-", "−") }), !honest && slip !== undefined ? [["§op.yes", slip]] : []);
  }
  const a = ri(rng, 2, 9);
  const b = ri(rng, 2, 9);
  const c = ri(rng, 2, 9);
  const variants = [`(${a} + ${b}) × ${c}`, `${a} + ${b} × ${c}`, `${a} × (${b} + ${c})`, `${a} × ${b} + ${c}`];
  const values = [(a + b) * c, a + b * c, a * (b + c), a * b + c];
  const unique = variants.map((v, i) => ({ v, n: values[i]! })).filter((x, i, arr) => arr.findIndex((y) => y.n === x.n) === i);
  const chosen = shuffle(rng, unique).slice(0, 3);
  if (chosen.length < 2) return orderOps(rng, l, kind, modeIn);
  const target = chosen[0]!;
  // F-2026-12-18-0702: a target with brackets (forms 0 and 2) has its bracket moved in the other one; offered whenever it
  // makes a different number, so a child who picked the moved bracket is recognisable. Forms 1 and 3 have no brackets to move.
  const targetForm = variants.indexOf(target.v);
  const moved = targetForm === 0 || targetForm === 2 ? 2 - targetForm : -1;
  const movedTag: [string, string][] = moved >= 0 && values[moved] !== target.n ? [[variants[moved]!, "bracket-moved"]] : [];
  return tagWrong(pickAsk(rng, target.v, chosen.slice(1).map((x) => x.v), "orderBracket", { t: target.n }), movedTag);
}

// ---------------------------------------------------------------- laws, patterns and methods

/** One tag per wrong number: when two slips write the same number the first one listed names it; the right answer is never tagged. */
function firstSlips(slips: [number, string][], right: number): [number, string][] {
  return slips.filter(([value], i) => value !== right && slips.findIndex(([v]) => v === value) === i);
}

function law(rng: Rng, l: Level, kind: "split" | "distrib" | "three" | "bestPair" | "times" | "more" | "index" | "indexSlip" | "binomial" | "matchArea" | "expand" | "method"): Ask {
  const hi = byTier(l.tier, 6, 9, 12);
  if (kind === "split") {
    const a = ri(rng, 3, 9);
    const t = ri(rng, 1, 4);
    const o = ri(rng, 2, 9);
    // The blank is the ones digit. Three wrong answers are named (F-2026-12-18-0801): a × o, the ones partial product written where
    // the part belongs (`partial-product-slip`); the whole number copied (`whole-kept`); the tens part written again (`part-repeated`).
    const slips = firstSlips([[a * o, "partial-product-slip"], [t * 10 + o, "whole-kept"], [t * 10, "part-repeated"]], o);
    return tagWrong(keypadAsk(rng, o, "lawSplit", {}, `${a} × ${t * 10 + o} = ${a} × ${t * 10} + ${a} × ?`, { maxLen: 3, spread: 2 }), slips);
  }
  if (kind === "distrib") {
    // F-2026-12-18-1101: a x (b + c) read three ways a child can believe: the brackets left out (a x b + c), only one product
    // (a x b or a x c alone), the three numbers added (a + b + c). The numbers are re-rolled until those values and the right
    // answer are all different, so each decoy names exactly one slip.
    let [a, b, c] = [0, 0, 0];
    const apart = (): boolean => {
      const values = [a * b, a * c, a * b + c, a + b + c, a * (b + c)];
      return new Set(values).size === values.length;
    };
    for (let g = 0; g < 200 && !apart(); g++) [a, b, c] = [ri(rng, 2, hi), ri(rng, 2, hi), ri(rng, 2, hi)];
    if (!apart()) [a, b, c] = [4, 2, 3];
    const one = rng() < 0.5 ? a * b : a * c;
    const slips: [number, string][] = [[a * b + c, "bracket-ignored"], [a + b + c, "added-instead"], [one, "one-product-only"]];
    return tagWrong(keypadAsk(rng, a * (b + c), "lawDistrib", {}, `${a} × (${b} + ${c}) = ?`, { maxLen: 4, spread: 6 }), slips);
  }
  if (kind === "three") {
    // F-2026-12-18-9501: G3 stays with the pairs a third grader knows (2 x 5, 4 x 5, 2 x 50); 5 x 20 and 4 x 25 are G4 work,
    // so the hardest tier uses the same three pairs as tier 2.
    const pairs: [number, number][] = [[2, 5], [4, 5], [2, 50]];
    const [p, q] = pick(rng, pairs.slice(0, byTier(l.tier, 2, 3, 3)));
    const c = ri(rng, 3, 9);
    const order = shuffle(rng, [p, c, q]);
    // F-2026-12-18-0801: the pair alone (the third number forgotten), the three added up, and the pair's trailing zeros dropped
    // (10 or 100 read as 1, 20 as 2) before times the third number.
    let bare = p * q;
    while (bare % 10 === 0) bare /= 10;
    const slips = firstSlips([[p * q, "pair-only"], [p + q + c, "added-instead"], [bare * c, "dropped-zero"]], p * q * c);
    return tagWrong(keypadAsk(rng, p * q * c, "lawThree", {}, `${order.join(" × ")} = ?`, { maxLen: 5, spread: 20 }), slips);
  }
  if (kind === "bestPair") {
    const pairs: [number, number][] = [[2, 5], [4, 5], [5, 6], [4, 25], [5, 8]];
    const [p, q] = pick(rng, pairs);
    let c = ri(rng, 3, 9);
    while ((p * c) % 10 === 0 || (q * c) % 10 === 0) c = ri(rng, 3, 9);
    const nums = shuffle(rng, [p, q, c]);
    const right = `${Math.min(p, q)} × ${Math.max(p, q)}`;
    const allPairs = [[nums[0]!, nums[1]!], [nums[0]!, nums[2]!], [nums[1]!, nums[2]!]].map(([x, y]) => `${Math.min(x!, y!)} × ${Math.max(x!, y!)}`);
    return pickAsk(rng, right, allPairs.filter((x) => x !== right), "lawBestPair", { list: nums.join(" × ") });
  }
  if (kind === "times" || kind === "more") {
    const n = ri(rng, 3, 9);
    const k = ri(rng, 3, byTier(l.tier, 5, 7, 9));
    const nameA = pick(rng, ["Ana", "Leo", "Mia", "Sam"]);
    const nameB = pick(rng, ["Zoe", "Ben", "Eli", "Ivy"]);
    return kind === "times"
      ? keypadAsk(rng, n * k, "lawTimes", { a: nameA, b: nameB, n, k }, `${n} × ${k} = ?`, { maxLen: 3, spread: k })
      : keypadAsk(rng, n + k, "lawMore", { a: nameA, b: nameB, n, k }, `${n} + ${k} = ?`, { maxLen: 3, spread: k });
  }
  if (kind === "index") {
    const base = ri(rng, 2, 5);
    const m = ri(rng, 2, 5);
    const n = ri(rng, 2, 5);
    return keypadAsk(rng, m + n, "lawIndex", {}, `${base}${sup(m)} × ${base}${sup(n)} = ${base}^?`, { maxLen: 2, spread: 2 });
  }
  if (kind === "indexSlip") {
    const lines: string[] = [];
    let slip = "";
    const slipAt = ri(rng, 0, 2);
    const used = new Set<number>();
    for (let i = 0; i < 3; i++) {
      let base = ri(rng, 2, 6);
      while (used.has(base)) base = ri(rng, 2, 6);
      used.add(base);
      const m = ri(rng, 2, 4);
      const n = ri(rng, 2, 4);
      const e = i === slipAt ? (m * n === m + n ? m + n + 1 : m * n) : m + n;
      const line = `${base}${sup(m)} × ${base}${sup(n)} = ${base}${sup(e)}`;
      lines.push(line);
      if (i === slipAt) slip = line;
    }
    return pickAsk(rng, slip, lines.filter((x) => x !== slip), "lawIndexSlip", {});
  }
  if (kind === "binomial") {
    const a = ri(rng, 1, 5);
    const b = ri(rng, a + 1, 7);
    const right = `x${sup(2)} + ${a + b}x + ${a * b}`;
    return pickAsk(rng, right, labelsOf(right, [`x${sup(2)} + ${a * b}x + ${a + b}`, `x${sup(2)} + ${a + b}`, `x${sup(2)} + ${a * b}`, `x${sup(2)} + ${a + b}x`]), "lawBinomial", { x: `(x + ${a})(x + ${b})` });
  }
  if (kind === "matchArea") {
    const a = ri(rng, 1, 5);
    const b = ri(rng, a + 1, 7);
    const right = `(x + ${a})(x + ${b})`;
    return pickAsk(rng, right, labelsOf(right, [`(x + ${a + b})(x + ${a * b})`, `(x + ${a + 1})(x + ${b})`, `(x + ${a})(x + ${b + 2})`, `(x + ${a * b})(x + 1)`]), "lawMatch", { s: `x${sup(2)} + ${a + b}x + ${a * b}` });
  }
  if (kind === "expand") {
    const a = ri(rng, 2, 9);
    const b = ri(rng, 2, 9);
    const right = `${a}x + ${a * b}`;
    return pickAsk(rng, right, labelsOf(right, [`${a}x + ${b}`, `x + ${a * b}`, `${a}x + ${a + b}`, `${a + b}x`]), "lawExpand", { x: `${a}(x + ${b})` });
  }
  // method: mental, written, calculator
  const form = ri(rng, 0, 2);
  if (form === 0) {
    const a = 10 * ri(rng, 2, 9);
    const b = 10 * ri(rng, 1, 9);
    return pickAsk(rng, "§op.inHead", ["§op.onPaper", "§op.calculator"], "lawMethod", { x: `${a} + ${b}` });
  }
  if (form === 1) {
    const a = ri(rng, 120, 480);
    const b = ri(rng, 12, 48);
    return pickAsk(rng, "§op.onPaper", ["§op.inHead", "§op.calculator"], "lawMethod", { x: `${a} × ${b}` });
  }
  const a = ri(rng, 3000, 9000) + 0.37;
  const b = ri(rng, 12, 98) + 0.83;
  return pickAsk(rng, "§op.calculator", ["§op.inHead", "§op.onPaper"], "lawMethod", { x: `${clean(a)} × ${clean(b)}` });
}

export function rollOperon(spec: OpSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "story": return story(rng, l, spec.kind);
    case "ashore": return ashore(rng, l);
    case "barrel": return barrel(rng, l);
    case "coconutraft": return coconutRaft(rng, l);
    case "shellflash": return shellFlash(rng, l);
    case "bridgehop": return bridgeHop(rng, l);
    case "teentrain": return teenTrain(rng, l);
    case "dealout": return dealOut(rng, l);
    case "fairstamp": return fairStamp(rng, l);
    case "partybags": return partyBags(rng, l);
    case "tidecrabs": return tideCrabs(rng, l);
    case "nibbles": return nibbles(rng, l);
    case "signbridge": return signBridge(rng, l);
    case "sketch": return sketch(rng, l);
    case "storylines": return storylines(rng, l);
    case "signboard": return signboard(rng, l);
    case "ferry": return ferry(rng, l);
    case "tentray": return tenTray(rng, l);
    case "shellpop": return shellPop(rng, l);
    case "factfish": return factFish(rng, l);
    case "factcrates": return factCratesRound(rng, l);
    case "hands": return fingerHands(rng, l);
    case "skygate": return skyGate(rng, l);
    case "bond": return bond(rng, l, spec.kind, spec.total);
    case "fact": return fact(rng, l, spec.kind, spec.op ?? "both", spec.cap);
    case "swap": return swap(rng, l, spec.kind, spec.ops ?? ["+", "−"]);
    case "mental": return mental(rng, l, spec.kind, spec.op ?? "both");
    case "column": return column(rng, l, spec.kind);
    case "group": return group(rng, l, spec.kind);
    case "table": return table(rng, l, spec.kind, spec.tables);
    case "mult": return mult(rng, l, spec.kind, spec.da, spec.db);
    case "divide": return divide(rng, l, spec.kind);
    case "order": return orderOps(rng, l, spec.kind, spec.mode ?? "any");
    case "law": return law(rng, l, spec.kind);
  }
}

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollOperon);
