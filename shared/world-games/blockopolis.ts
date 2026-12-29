import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, clean, fixed, keypadAsk, opts, pick, pickAsk, ri, wrongNumbers, type Ask, type Level, type Opt } from "./common.js";
import { blockShutter } from "./shutter.js";
import { towerFrame } from "./towerframe.js";
import { tellFlash } from "./tellflash.js";
import { worldGameDefiner } from "./defineGame.js";

// Blockopolis (place value): a city built from ones, tens and hundreds. One generator per family; the activity
// picks the family and its settings, the continent (grade) and tier set how big the numbers get.

export type PvSpec =
  | { world: "pv"; family: "blocks"; zeros?: boolean }
  | { world: "pv"; family: "build"; tensOnly?: boolean }
  | { world: "pv"; family: "bundle" }
  | { world: "pv"; family: "tradeUp" }
  | { world: "pv"; family: "frame"; kind: "read" | "more" | "hidden" }
  | { world: "pv"; family: "towerframe" }
  | { world: "pv"; family: "shutter" }
  | { world: "pv"; family: "tellflash" }
  | { world: "pv"; family: "teen" }
  | { world: "pv"; family: "digit"; ask: "value" | "place" | "digit" }
  | { world: "pv"; family: "compose"; zeros?: boolean }
  | { world: "pv"; family: "partition"; kind: "std" | "tens" | "ways" }
  | { world: "pv"; family: "zeroPlace" }
  | { world: "pv"; family: "swap"; kind: "duel" | "pick"; zero?: boolean }
  | { world: "pv"; family: "step"; units: number[]; dir?: "up" | "down" | "both"; ui?: "keypad" | "pick" | "hop" | "digit" }
  | { world: "pv"; family: "round"; to?: number | "any"; kind?: "pick" | "sort" | "look" }
  | { world: "pv"; family: "roundDec" }
  | { world: "pv"; family: "shift"; ops: ("mul" | "div")[]; factors: number[]; ui?: "keypad" | "pick" | "undo" | "size"; pow?: boolean; decimals?: boolean }
  | { world: "pv"; family: "expanded"; dir: "toNum" | "pick" | "type" }
  | { world: "pv"; family: "tenTimes" }
  | { world: "pv"; family: "decimal"; ask: "value" | "place" | "digit" | "expanded"; upto: 1 | 2 | 3 }
  | { world: "pv"; family: "decLine"; step: number }
  | { world: "pv"; family: "compare"; kind: "dec" | "int" }
  | { world: "pv"; family: "order"; kind: "dec" | "int"; dir?: "asc" | "desc" }
  | { world: "pv"; family: "powers"; kind: "read" | "write"; neg?: boolean }
  | { world: "pv"; family: "sigfig"; kind: "count" | "catch" | "round" }
  | { world: "pv"; family: "precision" }
  | { world: "pv"; family: "standard"; kind: "toStd" | "fromStd" | "isStd" | "compare" | "order"; big?: boolean };

const SUPERSCRIPT: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
/** `-3` as `⁻³`. */
const sup = (e: number): string => String(e).split("").map((c) => SUPERSCRIPT[c]!).join("");
const power = (e: number): string => `10${sup(e)}`;

const MARKS = { th: "🟪", h: "🟥", t: "🟧", o: "🟦" } as const;

/** Singular / plural words for the four block sizes (translated at present time). */
const unitWord = (place: number, count: number): string => `§pv.${["o", "t", "h", "k"][place]}${count === 1 ? "1" : "n"}`;
const withUnit = (count: number, place: number): string => `${count} ${unitWord(place, count)}`;

/** Answer choices with no repeats (a decoy that equals another choice is dropped). */
const uniq = (labels: string[]): Opt[] => opts([...new Set(labels)]);

const digitsOf = (n: number): number[] => String(n).split("").map(Number);
const decPlaces = (x: number): number => (String(clean(x)).split(".")[1] ?? "").length;
const show = (x: number): string => fixed(x, decPlaces(x));

/** `count` distinct strings, `correct` excluded: the candidates first, then `fill` strings made up on the spot. */
function distinct(correct: string, candidates: string[], count: number, fill: (k: number) => string): string[] {
  const out: string[] = [];
  for (const c of candidates) if (c !== correct && !out.includes(c) && out.length < count) out.push(c);
  for (let k = 1; out.length < count && k < 400; k++) {
    const f = fill(k);
    if (f !== correct && !out.includes(f)) out.push(f);
  }
  return out;
}

const blocksPicture = (n: number) => ({ kind: "blocks", th: Math.floor(n / 1000) % 10, h: Math.floor(n / 100) % 10, t: Math.floor(n / 10) % 10, o: n % 10 });

/** How many digits a continent's whole numbers have: K, G1 ... G6. */
const LEN = [1, 2, 3, 4, 6, 7, 7];

/** A whole number with `len` digits; `zeros` forces a zero in a middle place. */
function numberOf(rng: Rng, len: number, zeros = false): number {
  if (len === 1) return ri(rng, 1, 9);
  const digits = [ri(rng, 1, 9)];
  for (let i = 1; i < len; i++) digits.push(ri(rng, 0, 9));
  if (zeros && len >= 3) digits[ri(rng, 1, len - 2)] = 0;
  if (digits[len - 1] === 0 && !zeros) digits[len - 1] = ri(rng, 1, 9);
  return Number(digits.join(""));
}

/** Numbers that look like `n` to a child who mixes up the places: swapped digits, a digit one off, a shifted zero. */
function lookalikes(rng: Rng, n: number, count: number): number[] {
  const d = String(n).split("");
  const cands: number[] = [];
  for (let i = 0; i < d.length - 1; i++) {
    const s = [...d];
    [s[i], s[i + 1]] = [s[i + 1]!, s[i]!];
    if (s[0] !== "0") cands.push(Number(s.join("")));
  }
  for (let i = 0; i < d.length; i++) {
    for (const dv of [1, -1]) {
      const v = Number(d[i]) + dv;
      if (v < 0 || v > 9 || (i === 0 && v === 0)) continue;
      const s = [...d];
      s[i] = String(v);
      cands.push(Number(s.join("")));
    }
  }
  cands.push(n * 10, Math.floor(n / 10));
  const out = shuffle(rng, [...new Set(cands)].filter((v) => v !== n && v > 0)).slice(0, count);
  return out.length === count ? out : wrongNumbers(rng, n, out, count, Math.max(3, Math.floor(n / 10)), (x) => x > 0);
}

/** `n` written as pieces, biggest first, e.g. 2105 -> [1000, 1000, 100, 5 x 1]. */
function piecesOf(n: number): number[] {
  const out: number[] = [];
  digitsOf(n).forEach((dg, i, all) => {
    const value = 10 ** (all.length - 1 - i);
    for (let k = 0; k < dg; k++) out.push(value);
  });
  return out;
}

function blocks(rng: Rng, l: Level, zeros: boolean): Ask {
  const len = Math.max(2, Math.min(4, l.lv + 1));
  const n = numberOf(rng, len, zeros || (l.tier >= 3 && len >= 3));
  const wrong = lookalikes(rng, n, 3);
  return pickAsk(rng, n, wrong, "blocks", {}, blocksPicture(n));
}

function build(rng: Rng, l: Level, tensOnly: boolean): Ask {
  const len = tensOnly ? 2 : Math.max(2, Math.min(4, l.lv + 1));
  let n = numberOf(rng, len, l.tier >= 2 && len >= 3);
  if (tensOnly) n = ri(rng, 1, 9) * 10;
  const values = [1000, 100, 10, 1].filter((v) => v <= 10 ** (len - 1));
  const target = piecesOf(n).join(",");
  const emojiFor: Record<number, string> = { 1: MARKS.o, 10: MARKS.t, 100: MARKS.h, 1000: MARKS.th };
  const wrongA = piecesOf(n + (tensOnly ? 10 : 1)).join(",");
  const wrongB = piecesOf(Math.max(1, n - (tensOnly ? 10 : 1))).join(",");
  const digitSum = piecesOf(n).length;
  return {
    game: "tray",
    payload: {
      pieces: values.map((v) => ({ id: String(v), label: String(v), value: v, emoji: emojiFor[v]! })),
      target: n,
      showTotal: l.tier < 3,
      cap: Math.max(digitSum + 4, 12),
    },
    correctId: target,
    options: opts([target, wrongA, wrongB]),
    prompt: tensOnly ? "buildTens" : "build",
    vars: { n },
    rule: { kind: "tray", target: n, fewest: digitSum },
  };
}

function bundle(rng: Rng, l: Level): Ask {
  const n = ri(rng, 11, 99);
  const small = l.lv >= 2 && l.tier >= 2 ? 1 : 0; // tens into hundreds from G2 tier 2 on
  const hi = Math.floor(n / 10);
  const lo = n % 10;
  const label = (a: number, b: number): string => `${withUnit(a, small + 1)} ${withUnit(b, small)}`;
  const correct = label(hi, lo);
  const wrong = distinct(correct, [label(lo, hi), label(hi + 1, lo), label(hi, lo + 10), label(Math.max(0, hi - 1), lo)], 3, (k) => label(hi + k, lo));
  const labels = shuffle(rng, [correct, ...wrong]);
  return {
    game: "pick",
    payload: { options: opts(labels) },
    correctId: correct,
    options: opts(labels),
    prompt: "bundle",
    vars: { n, $small: `pv.${["o", "t"][small]}n` },
  };
}

function tradeUp(rng: Rng, l: Level): Ask {
  const hi = ri(rng, 1, 8);
  const lo = ri(rng, 10, 18);
  const small = l.lv >= 2 && l.tier >= 2 ? 1 : 0;
  const label = (a: number, b: number): string => `${withUnit(a, small + 1)} ${withUnit(b, small)}`;
  const correct = label(hi + 1, lo - 10);
  const wrong = distinct(correct, [label(hi, lo - 10), label(hi + 2, lo - 10), label(hi + 1, lo), label(hi + 1, lo - 9)], 3, (k) => label(hi + 1 + k, lo - 10));
  const labels = shuffle(rng, [correct, ...wrong]);
  return {
    game: "pick",
    payload: { options: opts(labels) },
    correctId: correct,
    options: opts(labels),
    prompt: "tradeUp",
    vars: { start: label(hi, lo) },
  };
}

function frame(rng: Rng, l: Level, kind: "read" | "more" | "hidden"): Ask {
  const max = l.lv === 0 ? byTier(l.tier, 10, 10, 20) : 20;
  const emoji = pick(rng, ["🍎", "🐟", "🍪", "⭐", "🐞", "🍓"]);
  if (kind === "read") {
    const n = ri(rng, 3, max);
    const wrong = wrongNumbers(rng, n, [n - 1, n + 1, n - 2, n + 2], 3, 2, (x) => x >= 1);
    return pickAsk(rng, n, wrong, "frameRead", {}, { kind: "dots", count: n, emoji, per: 5 });
  }
  if (kind === "more") {
    const n = ri(rng, 1, 9);
    const answer = 10 - n;
    const wrong = wrongNumbers(rng, answer, [n, answer + 1, answer - 1], 3, 2, (x) => x >= 0 && x <= 10);
    return pickAsk(rng, answer, wrong, "frameMore", { n }, { kind: "dots", count: n, emoji, per: 5 });
  }
  const seen = ri(rng, 2, 8);
  const hidden = 10 - seen;
  const wrong = wrongNumbers(rng, hidden, [seen, hidden + 1, hidden - 1], 3, 2, (x) => x >= 1 && x <= 10);
  return pickAsk(rng, hidden, wrong, "frameHidden", { seen }, { kind: "dots", count: seen, emoji, per: 5 });
}

function teen(rng: Rng): Ask {
  const o = ri(rng, 1, 9);
  const n = 10 + o;
  if (rng() < 0.5) {
    const wrong = wrongNumbers(rng, o, [1, o + 1, o - 1, 10], 3, 2, (x) => x >= 0 && x <= 10);
    return pickAsk(rng, o, wrong, "teenOnes", { n }, blocksPicture(n));
  }
  const wrong = wrongNumbers(rng, n, [n + 1, n - 1, o, 10 * o + 1], 3, 2, (x) => x >= 2);
  return pickAsk(rng, n, wrong, "teenNum", { o }, { kind: "text", text: `${MARKS.t}${MARKS.o.repeat(o)}` });
}

/** A number with all-different digits (so a digit names exactly one place). */
function uniqueDigits(rng: Rng, len: number): number[] {
  return shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, len);
}

function digit(rng: Rng, l: Level, ask: "value" | "place" | "digit"): Ask {
  const len = Math.max(2, Math.min(LEN[l.lv]!, l.lv === 3 && l.tier === 1 ? 3 : 7));
  const ds = uniqueDigits(rng, len);
  const idx = ri(rng, 0, len - 1);
  const d = ds[idx]!;
  const place = len - 1 - idx;
  const n = Number(ds.join(""));
  if (ask === "value") {
    const answer = d * 10 ** place;
    const near = [d * 10 ** (place + 1), d * 10 ** Math.max(0, place - 1), d, d * 10 ** (len - 1)];
    const wrong = distinct(String(answer), near.map(String), 3, (k) => String(d * 10 ** (place + k + 1)));
    return pickAsk(rng, answer, wrong.map(Number), "digitValue", { d, n });
  }
  if (ask === "place") {
    const correct = `§pv.pl.${place}`;
    const others = shuffle(rng, [...Array(len).keys()].filter((p) => p !== place)).map((p) => `§pv.pl.${p}`);
    const wrong = distinct(correct, others, Math.min(3, len - 1), (k) => `§pv.pl.${place + k}`);
    return pickAsk(rng, correct, wrong, "digitPlace", { d, n });
  }
  const correct = String(d);
  const wrong = distinct(correct, ds.map(String), 3, (k) => String((d + k) % 10));
  return pickAsk(rng, correct, wrong, "digitWhich", { place: `§pv.pl.${place}`, n });
}

function compose(rng: Rng, l: Level, zeros: boolean): Ask {
  const len = Math.max(2, Math.min(4, l.lv + 1));
  const n = numberOf(rng, len, zeros);
  const ds = digitsOf(n);
  const parts = ds.map((dg, i) => `${dg} ${unitWord(len - 1 - i, dg)}`).join(", ");
  const wrong = lookalikes(rng, n, 3);
  return pickAsk(rng, n, wrong, "compose", { parts });
}

function partition(rng: Rng, l: Level, kind: "std" | "tens" | "ways"): Ask {
  if (kind === "std") {
    const len = Math.max(3, Math.min(4, l.lv + 1));
    const n = numberOf(rng, len, false);
    const ds = digitsOf(n);
    const gap = ri(rng, 0, len - 1);
    const val = (i: number): number => ds[i]! * 10 ** (len - 1 - i);
    const expr = ds.map((_, i) => (i === gap ? "?" : String(val(i)))).filter((s) => s !== "0").join(" + ");
    return keypadAsk(rng, val(gap), "partStd", { n }, expr, { spread: 10 ** (len - 2) });
  }
  if (kind === "tens") {
    const n = ri(rng, 21, 99);
    const t = Math.floor(n / 10);
    if (rng() < 0.5) {
      const shown = ri(rng, 1, t - 1);
      return keypadAsk(rng, n - shown * 10, "partTens", { n, t: shown }, `${n} = ${shown} ${withUnit(shown, 1).split(" ").slice(1).join(" ")} + ?`, { spread: 6 });
    }
    return keypadAsk(rng, t - 1, "partTensCount", { n, o: (n % 10) + 10 }, `${n} = ? ${withUnit(2, 1).split(" ").slice(1).join(" ")} + ${(n % 10) + 10} ${unitWord(0, 2)}`, { spread: 3 });
  }
  const n = ri(rng, 21, 99);
  const t = Math.floor(n / 10);
  const o = n % 10;
  const label = (a: number, b: number): string => `${withUnit(a, 1)} ${withUnit(b, 0)}`;
  const correct = label(t - 1, o + 10);
  const wrong = distinct(correct, [label(t, o + 10), label(t - 1, o), label(t + 1, o + 10), label(t - 2, o + 10)], 3, (k) => label(t + k, o));
  const labels = shuffle(rng, [correct, ...wrong]);
  return { game: "pick", payload: { options: opts(labels) }, correctId: correct, options: opts(labels), prompt: "partWays", vars: { n } };
}

function zeroPlace(rng: Rng, l: Level): Ask {
  const len = Math.max(3, Math.min(4, l.lv + 1));
  const place = ri(rng, 1, len - 2);
  const make = (zeroAt: number | null): number => {
    const ds = uniqueDigits(rng, len);
    if (zeroAt !== null) ds[len - 1 - zeroAt] = 0;
    return Number(ds.join(""));
  };
  const answer = make(place);
  const wrong = new Set<number>();
  for (let tries = 0; wrong.size < 3 && tries < 60; tries++) {
    const w = make(null);
    if (String(w)[len - 1 - place] !== "0") wrong.add(w);
  }
  return pickAsk(rng, answer, [...wrong], "zeroPlace", { place: `§pv.pl.${place}` });
}

function swap(rng: Rng, l: Level, kind: "duel" | "pick", zero: boolean): Ask {
  const len = Math.max(2, Math.min(4, l.lv + 1));
  let n = numberOf(rng, len, zero);
  const ds = digitsOf(n);
  if (kind === "duel") {
    // Swap the first two digits; make sure they differ.
    if (ds[0] === ds[1]) ds[1] = (ds[1]! % 9) + 1;
    n = Number(ds.join(""));
    const sw = Number([ds[1], ds[0], ...ds.slice(2)].join(""));
    if (sw === n || String(sw).length !== String(n).length) return swap(rng, l, kind, zero);
    const dir = pick(rng, ["bigger", "smaller"] as const);
    const win = (dir === "bigger" ? n > sw : n < sw) ? "a" : "b";
    return {
      game: "duel",
      payload: { a: { label: String(n) }, b: { label: String(sw) }, ask: dir, allowEqual: false },
      correctId: win,
      options: opts(["a", "b"]),
      prompt: dir === "bigger" ? "swapBig" : "swapSmall",
      vars: {},
    };
  }
  // Swap the last two digits (the ones and the tens).
  const out = [...ds];
  [out[len - 1], out[len - 2]] = [out[len - 2]!, out[len - 1]!];
  const sw = Number(out.join(""));
  if (sw === n) return swap(rng, l, kind, zero);
  const wrong = lookalikes(rng, sw, 3).filter((v) => v !== n);
  while (wrong.length < 3) wrong.push(n + (wrong.length + 2) * 7);
  return pickAsk(rng, sw, [...new Set(wrong)].slice(0, 3), "swapPick", { n });
}

function step(rng: Rng, l: Level, units: number[], dirSpec: "up" | "down" | "both", ui: "keypad" | "pick" | "hop" | "digit"): Ask {
  const u = pick(rng, units);
  const dir = dirSpec === "both" ? pick(rng, ["up", "down"] as const) : dirSpec;
  const maxU = Math.max(...units);
  const hi = Math.max(99, maxU * 10 - 1);
  const lo = Math.max(11, maxU * 2);
  let n = ri(rng, lo, hi);
  if (ui === "digit") {
    // No carry or borrow: the digit at the changed place can take the step.
    const place = String(u).length - 1;
    const ds = digitsOf(n);
    const at = ds.length - 1 - place;
    ds[at] = dir === "up" ? ri(rng, 0, 8) : ri(rng, 1, 9);
    if (ds[0] === 0) ds[0] = ri(rng, 1, 9);
    n = Number(ds.join(""));
    const len = ds.length;
    const correct = `§pv.pl.${place}`;
    const others = shuffle(rng, [...Array(Math.min(len, 6)).keys()].filter((p) => p !== place)).map((p) => `§pv.pl.${p}`);
    const wrong = distinct(correct, others, 3, (k) => `§pv.pl.${place + k}`);
    return pickAsk(rng, correct, wrong, dir === "up" ? "stepDigitUp" : "stepDigitDown", { n, u });
  }
  const answer = dir === "up" ? n + u : n - u;
  if (ui === "hop") {
    const k = ri(rng, 1, 3);
    const mid = 3;
    const base = n - mid * u < 0 ? mid * u : n;
    const tickVals = Array.from({ length: 7 }, (_, i) => base + (i - mid) * u);
    const target = dir === "up" ? base + k * u : base - k * u;
    const label = (v: number): string => String(v);
    return {
      game: "hop",
      payload: { ticks: tickVals.map((v) => ({ id: label(v), label: label(v) })), start: mid },
      correctId: label(target),
      options: opts([label(target), label(target + u), label(target - u)]),
      prompt: dir === "up" ? "hopUp" : "hopDown",
      vars: { n: base, k, u },
    };
  }
  if (ui === "pick") {
    const near = [dir === "up" ? n - u : n + u, dir === "up" ? n + u * 10 : n - u * 10, answer + (u >= 10 ? u / 10 : 10), answer + (dir === "up" ? u : -u)];
    const wrong = wrongNumbers(rng, answer, near, 3, Math.max(2, u), (x) => x > 0);
    return pickAsk(rng, answer, wrong, dir === "up" ? "stepUp" : "stepDown", { n, u });
  }
  return keypadAsk(rng, answer, dir === "up" ? "stepUp" : "stepDown", { n, u }, `${n} ${dir === "up" ? "+" : "−"} ${u} =`, { spread: Math.max(2, u) });
}

function roundAsk(rng: Rng, l: Level, toSpec: number | "any" | undefined, kind: "pick" | "sort" | "look"): Ask {
  const unitFor = (): number => {
    if (typeof toSpec === "number") return toSpec;
    if (toSpec === "any") return pick(rng, l.lv >= 5 ? [10, 100, 1000, 10000, 100000] : [10, 100, 1000, 10000]);
    return l.lv <= 2 ? 10 : l.lv === 3 ? byTier(l.tier, 10, 100, 100) : 1000;
  };
  const unit = unitFor();
  if (kind === "sort") {
    const lowBin = ri(rng, 2, 8) * unit;
    const hiBin = lowBin + unit;
    const items = new Set<number>();
    let guard = 0;
    while (items.size < 4 && guard++ < 80) {
      const v = lowBin + ri(rng, 1, unit - 1);
      if (v * 2 !== lowBin + hiBin) items.add(v);
    }
    const list = [...items];
    if (list.every((v) => v * 2 < lowBin + hiBin)) list[0] = hiBin - ri(rng, 1, unit / 2 - 1 || 1);
    if (list.every((v) => v * 2 > lowBin + hiBin)) list[0] = lowBin + ri(rng, 1, unit / 2 - 1 || 1);
    const lay = shuffle(rng, [...new Set(list)]);
    const bin = (v: number): number => (v * 2 < lowBin + hiBin ? lowBin : hiBin);
    const answer = lay.map((v) => `${v}=${bin(v)}`).join(",");
    return {
      game: "sort",
      payload: { items: lay.map((v) => ({ id: String(v), label: String(v) })), bins: [{ id: String(lowBin), label: String(lowBin) }, { id: String(hiBin), label: String(hiBin) }] },
      correctId: answer,
      options: opts([answer, lay.map((v) => `${v}=${lowBin}`).join(","), lay.map((v) => `${v}=${hiBin}`).join(",")]),
      prompt: "roundSort",
      vars: { to: unit },
    };
  }
  if (kind === "look") {
    const len = String(unit).length + 1 + (l.tier >= 3 ? 1 : 0);
    const ds = uniqueDigits(rng, Math.max(3, len));
    const n = Number(ds.join(""));
    const lookIdx = ds.length - String(unit).length; // the digit just right of the rounding place
    const correct = String(ds[lookIdx]!);
    const wrong = distinct(correct, [String(ds[lookIdx - 1]!), String(ds[lookIdx + 1] ?? ds[0]!), String(ds[0]!)], 3, (k) => String((Number(correct) + k) % 10));
    return pickAsk(rng, correct, wrong, "roundLook", { n, to: unit });
  }
  const n0 = ri(rng, unit * 2, unit * (l.lv >= 5 ? 99 : 40));
  const n = n0 % unit === 0 ? n0 + ri(rng, 1, unit - 1) : n0;
  const answer = Math.round(n / unit) * unit;
  const floor = Math.floor(n / unit) * unit;
  const other = floor === answer ? floor + unit : floor;
  const wrong = distinct(String(answer), [String(other), String(answer + unit), String(answer - unit), String(n)], 3, (k) => String(answer + (k + 1) * unit));
  return pickAsk(rng, answer, wrong.map(Number), "round", { n, to: unit });
}

const NEAREST = ["pv.nearest.0", "pv.nearest.1", "pv.nearest.2"];

function roundDec(rng: Rng, l: Level): Ask {
  const places = ri(rng, 0, 2);
  const whole = ri(rng, 1, l.lv >= 5 ? 99 : 9);
  const frac = String(ri(rng, 100, 999));
  const x = Number(`${whole}.${frac}`);
  const f = 10 ** places;
  const answer = clean(Math.round(x * f + 1e-9) / f);
  const text = (v: number): string => v.toFixed(places);
  const correct = text(answer);
  const wrong = distinct(correct, [text(clean(Math.floor(x * f) / f)), text(clean(Math.ceil(x * f) / f)), text(clean(answer + 1 / f)), text(clean(answer - 1 / f)), text(Math.round(x))], 3, (k) => text(clean(answer + k / f)));
  return pickAsk(rng, correct, wrong, "round", { n: `${whole}.${frac}`, $to: NEAREST[places]! });
}

function shift(rng: Rng, l: Level, ops: ("mul" | "div")[], factors: number[], ui: "keypad" | "pick" | "undo" | "size", pow: boolean, decimals: boolean): Ask {
  const pickOp = pick(rng, ops);
  const f = pick(rng, factors);
  const exp = Math.round(Math.log10(f));
  const fText = pow ? power(exp) : String(f);
  const base = (): number => {
    const whole = ri(rng, 1, l.lv >= 5 ? 999 : 99);
    return decimals || l.lv >= 5 ? clean(whole + ri(rng, 1, 9) / 10) : whole;
  };
  if (ui === "size") {
    const n = ri(rng, 12, 99);
    const all = [
      { label: `${n} × 0.1`, up: false }, { label: `${n} × 0.01`, up: false }, { label: `${n} ÷ 10`, up: false }, { label: `${n} ÷ 100`, up: false },
      { label: `${n} × 10`, up: true }, { label: `${n} × 100`, up: true }, { label: `${n} ÷ 0.1`, up: true }, { label: `${n} ÷ 0.01`, up: true },
    ];
    const ups = shuffle(rng, all.filter((a) => a.up)).slice(0, 2);
    const downs = shuffle(rng, all.filter((a) => !a.up)).slice(0, 2);
    const items = shuffle(rng, [...ups, ...downs]);
    const answer = items.map((i) => `${i.label}=${i.up ? "up" : "down"}`).join(",");
    return {
      game: "sort",
      payload: { items: items.map((i) => ({ id: i.label, label: i.label })), bins: [{ id: "up", label: "§pv.o.bigger", icon: "📈" }, { id: "down", label: "§pv.o.smaller", icon: "📉" }] },
      correctId: answer,
      options: opts([answer, items.map((i) => `${i.label}=up`).join(","), items.map((i) => `${i.label}=down`).join(",")]),
      prompt: "shiftSize",
      vars: { n },
    };
  }
  if (ui === "undo") {
    const r = base();
    const start = pickOp === "div" ? clean(r * f) : clean(r / f);
    return keypadAsk(rng, start, "shiftUndo", { n: r }, `? ${pickOp === "div" ? "÷" : "×"} ${fText} = ${show(r)}`, { dot: true, places: decPlaces(start), spread: 3, maxLen: 12 });
  }
  const n = base();
  const answer = clean(pickOp === "mul" ? n * f : n / f);
  const sign = pickOp === "mul" ? "×" : "÷";
  if (ui === "pick") {
    const near = [clean(n * f), clean(n / f), clean(n * f * 10), clean(n / f / 10)];
    const wrong = distinct(show(answer), near.map(show), 3, (k) => show(clean(answer * 10 ** k)));
    return pickAsk(rng, show(answer), wrong, "shift", { expr: `${show(n)} ${sign} ${fText}` });
  }
  return keypadAsk(rng, answer, "shift", { expr: `${show(n)} ${sign} ${fText}` }, `${show(n)} ${sign} ${fText} =`, { dot: true, places: decPlaces(answer), spread: 3, maxLen: 12 });
}

function expanded(rng: Rng, l: Level, dir: "toNum" | "pick" | "type"): Ask {
  const len = Math.max(3, Math.min(LEN[l.lv]!, l.lv >= 4 ? 5 : 4));
  const n = numberOf(rng, len, true);
  const ds = digitsOf(n);
  const part = (dg: number, i: number): number => dg * 10 ** (len - 1 - i);
  const text = (digits: number[]): string => digits.map((dg, i) => part(dg, i)).filter((v) => v > 0).join(" + ");
  if (dir === "pick") {
    const correct = text(ds);
    const alter = (f: (d: number[]) => number[]): string => text(f([...ds]));
    const wrong = distinct(
      correct,
      [
        alter((d) => { d[0] = (d[0]! % 9) + 1; return d; }),
        alter((d) => { const i = ri(rng, 1, len - 1); d[i] = (d[i]! + 1) % 10; return d; }),
        alter((d) => [d[1]!, d[0]!, ...d.slice(2)]),
        alter((d) => { d.reverse(); return d; }),
      ],
      3,
      (k) => text(ds.map((x, i) => (i === len - 1 ? (x + k) % 10 : x))),
    );
    const labels = shuffle(rng, [correct, ...wrong]);
    return { game: "pick", payload: { options: opts(labels) }, correctId: correct, options: opts(labels), prompt: "expandedForm", vars: { n } };
  }
  const expr = text(ds);
  if (dir === "type") return keypadAsk(rng, n, "expandedType", { expr }, `${expr} =`, { spread: 10 ** (len - 2), maxLen: len + 2 });
  const wrong = lookalikes(rng, n, 3);
  return pickAsk(rng, n, wrong, "expandedNum", {}, { kind: "text", text: expr });
}

function tenTimes(rng: Rng): Ask {
  const d = ri(rng, 1, 9);
  const place = ri(rng, 1, 4);
  const v = d * 10 ** place;
  const dirLeft = rng() < 0.5;
  const k = ri(rng, 1, 2);
  const answer = dirLeft ? v * 10 ** k : v / 10 ** k;
  const wrong = distinct(String(answer), [String(dirLeft ? v / 10 ** k : v * 10 ** k), String(dirLeft ? v * 10 ** (k + 1) : v / 10 ** (k + 1)), String(dirLeft ? v + 10 ** k : v - 10 ** k), String(d)], 3, (n) => String(answer * 10 ** n));
  return pickAsk(rng, answer, wrong.map(Number), "tenTimes", { v, k, $dir: dirLeft ? "pv.o.left" : "pv.o.right" });
}

/** A decimal with `upto` places whose digits are all different, the last one never zero. */
function decimalNumber(rng: Rng, l: Level, upto: number): { text: string; ds: number[]; whole: number } {
  const wholeLen = l.lv >= 5 ? 2 : 1;
  const ds = uniqueDigits(rng, wholeLen + upto);
  const whole = Number(ds.slice(0, wholeLen).join(""));
  return { text: `${whole}.${ds.slice(wholeLen).join("")}`, ds, whole };
}

function decimal(rng: Rng, l: Level, ask: "value" | "place" | "digit" | "expanded", upto: number): Ask {
  const u = Math.min(upto, byTier(l.tier, Math.max(1, upto - 1), upto, upto)) || 1;
  const { text, ds, whole } = decimalNumber(rng, l, u);
  const wholeLen = String(whole).length;
  const idx = ri(rng, 0, ds.length - 1);
  const d = ds[idx]!;
  const place = wholeLen - 1 - idx; // negative = decimal places
  const placeName = (p: number): string => (p >= 0 ? `§pv.pl.${p}` : `§pv.dp.${-p}`);
  if (ask === "value") {
    const value = clean(d * 10 ** place);
    const near = [clean(d * 10 ** (place + 1)), clean(d * 10 ** (place - 1)), d];
    const wrong = distinct(show(value), near.map(show), 3, (k) => show(clean(d * 10 ** (place - k - 1))));
    return pickAsk(rng, show(value), wrong, "decValue", { d, n: text });
  }
  if (ask === "place") {
    const correct = placeName(place);
    const others = shuffle(rng, [...Array(ds.length).keys()].map((i) => placeName(wholeLen - 1 - i)).filter((p) => p !== correct));
    const wrong = distinct(correct, others, Math.min(3, ds.length - 1), () => placeName(place - 1));
    return pickAsk(rng, correct, wrong, "decPlace", { d, n: text });
  }
  if (ask === "digit") {
    const correct = String(d);
    const wrong = distinct(correct, ds.map(String), 3, (k) => String((d + k) % 10));
    return pickAsk(rng, correct, wrong, "decDigit", { place: placeName(place), n: text });
  }
  const x = Number(text);
  const parts = ds.map((dg, i) => show(clean(dg * 10 ** (wholeLen - 1 - i)))).filter((s) => s !== "0");
  const expr = parts.join(" + ");
  const swapped = Number(`${ds[0]}.${[...ds.slice(1)].reverse().join("")}`);
  const wrong = distinct(show(x), [show(clean(x * 10)), show(clean(x / 10)), show(swapped)], 3, (k) => show(clean(x + k / 10 ** u)));
  const labels = shuffle(rng, [show(x), ...wrong]);
  return { game: "pick", payload: { options: opts(labels), picture: { kind: "text", text: expr } }, correctId: show(x), options: opts(labels), prompt: "decExpanded", vars: {} };
}

function decLine(rng: Rng, step: number): Ask {
  const base = ri(rng, 0, 8);
  const places = decPlaces(step);
  const ticks = Array.from({ length: 9 }, (_, i) => clean(base + i * step));
  const label = (v: number): string => fixed(v, places);
  const idx = ri(rng, 1, 7);
  return {
    game: "hop",
    payload: { ticks: ticks.map((v) => ({ id: label(v), label: label(v) })), start: 0 },
    correctId: label(ticks[idx]!),
    options: opts([label(ticks[idx]!), label(ticks[idx - 1]!), label(ticks[idx + 1]!)]),
    prompt: "hop",
    vars: { n: label(ticks[idx]!) },
  };
}

/** Two numbers that tempt a child to compare by length (0.45 against 0.5, 0.9 against 0.89). */
function trapPair(rng: Rng, kind: "dec" | "int", l: Level): [string, string, number, number] {
  if (kind === "int") {
    const len = Math.max(2, Math.min(LEN[l.lv]!, 7));
    const a = numberOf(rng, len);
    const b = lookalikes(rng, a, 1)[0]!;
    return [String(a), String(b), a, b];
  }
  const w = ri(rng, 0, 9);
  const a = ri(rng, 1, 9);
  const second = ri(rng, 1, 9);
  const y = clean(w + a / 10 + second / 100);
  const z = clean(w + (a === 9 ? 8 : a + 1) / 10);
  const [p, q] = rng() < 0.5 ? [y, z] : [z, y];
  return [show(p), show(q), p, q];
}

function compare(rng: Rng, l: Level, kind: "dec" | "int"): Ask {
  const [la, lb, a, b] = trapPair(rng, kind, l);
  const dir = pick(rng, ["bigger", "smaller"] as const);
  const win = (dir === "bigger" ? a > b : a < b) ? "a" : "b";
  return { game: "duel", payload: { a: { label: la }, b: { label: lb }, ask: dir, allowEqual: false }, correctId: win, options: opts(["a", "b"]), prompt: dir === "bigger" ? "swapBig" : "swapSmall", vars: {} };
}

function orderAsk(rng: Rng, l: Level, kind: "dec" | "int", dir: "asc" | "desc"): Ask {
  const k = byTier(l.tier, 3, 4, 5);
  const seen = new Map<number, string>();
  for (let t = 0; t < 80 && seen.size < k; t++) {
    const [la, lb, a, b] = trapPair(rng, kind, l);
    seen.set(a, la);
    if (seen.size < k) seen.set(b, lb);
  }
  const vals = [...seen.keys()].sort((x, y) => (dir === "asc" ? x - y : y - x));
  const labels = vals.map((v) => seen.get(v)!);
  return {
    game: "order",
    payload: { items: opts(shuffle(rng, labels)), dir },
    correctId: labels.join(","),
    options: uniq([labels.join(","), [...labels].reverse().join(","), shuffle(rng, labels).join(",")]),
    prompt: dir === "asc" ? "orderAsc" : "orderDesc",
    vars: {},
  };
}

function powers(rng: Rng, kind: "read" | "write", neg: boolean): Ask {
  const e = neg ? ri(rng, -3, 5) : ri(rng, 1, 6);
  const value = clean(10 ** e);
  if (kind === "read") {
    const wrong = distinct(show(value), [show(clean(10 ** (e + 1))), show(clean(10 ** (e - 1))), show(clean(e * 10)), show(clean(10 + e))], 3, (k) => show(clean(10 ** (e + k + 1))));
    return pickAsk(rng, show(value), wrong, "powRead", { p: power(e) });
  }
  const correct = power(e);
  const wrong = distinct(correct, [power(e + 1), power(e - 1), power(-e), power(e + 2)], 3, (k) => power(e - k - 1));
  return pickAsk(rng, correct, wrong, "powWrite", { n: show(value) });
}

/** A number written with `k` significant figures: digits, maybe a zero inside, a point somewhere. */
function sigNumber(rng: Rng): { text: string; sig: boolean[] } {
  const k = ri(rng, 1, 5);
  const ds: number[] = [ri(rng, 1, 9)];
  for (let i = 1; i < k; i++) ds.push(ri(rng, 0, 9));
  const style = ri(rng, 0, 2);
  if (style === 0) {
    // 0.00xyz
    const zeros = ri(rng, 1, 3);
    if (ds[k - 1] === 0 && k > 1) ds[k - 1] = ri(rng, 1, 9);
    const text = `0.${"0".repeat(zeros)}${ds.join("")}`;
    return { text, sig: text.split("").map((c, i) => c !== "." && i >= 2 + zeros) };
  }
  if (style === 1 || k === 1) {
    // integer, last digit not zero (so it is not ambiguous)
    if (ds[k - 1] === 0) ds[k - 1] = ri(rng, 1, 9);
    const text = ds.join("");
    return { text, sig: text.split("").map(() => true) };
  }
  // decimal: the point splits the digits (a trailing zero after the point counts)
  const p = ri(rng, 1, k - 1);
  const text = `${ds.slice(0, p).join("")}.${ds.slice(p).join("")}`;
  return { text, sig: text.split("").map((c) => c !== ".") };
}

const sf = (x: number, k: number): string => {
  const mag = Math.floor(Math.log10(Math.abs(x)));
  const f = 10 ** (mag - k + 1);
  const r = clean(Math.round(x / f) * f);
  const dec = Math.max(0, k - 1 - mag);
  return dec > 0 ? r.toFixed(dec) : String(Math.round(r));
};

function sigfig(rng: Rng, l: Level, kind: "count" | "catch" | "round"): Ask {
  if (kind === "count") {
    const { text, sig } = sigNumber(rng);
    const answer = sig.filter(Boolean).length;
    const wrong = wrongNumbers(rng, answer, [text.replace(".", "").length, text.replace(/[.]/g, "").replace(/^0+/, "").length, answer + 1, answer - 1], 3, 2, (x) => x >= 1 && x <= 7);
    return pickAsk(rng, answer, wrong, "sigCount", { n: text });
  }
  if (kind === "catch") {
    const { text, sig } = sigNumber(rng);
    const digitsIdx = text.split("").map((c, i) => ({ c, i })).filter((x) => x.c !== ".");
    const items = digitsIdx.map((x, k) => ({ id: `d${k}`, label: x.c, sig: sig[x.i]! }));
    const caught = items.filter((i) => i.sig).map((i) => i.id).sort();
    const all = items.map((i) => i.id).sort();
    return {
      game: "catch",
      payload: { target: "§pv.o.sig", items: items.map((i) => ({ id: i.id, label: i.label })) },
      correctId: caught.join(","),
      options: uniq([caught.join(","), all.join(","), caught.slice(0, -1).join(",") || "d0"]),
      prompt: "sigCatch",
      vars: { n: text },
      rule: { kind: "all", of: caught },
    };
  }
  const k = ri(rng, 1, byTier(l.tier, 2, 3, 3));
  const mag = ri(rng, -3, 5);
  const x = clean(Number(`${ri(rng, 1, 9)}.${ri(rng, 100, 999)}`) * 10 ** mag);
  const text = (v: number): string => (Math.abs(v) < 1 ? v.toFixed(Math.max(0, -Math.floor(Math.log10(v)) + 3)) : String(clean(v)));
  const shown = x < 1 ? text(x) : String(x);
  const correct = sf(x, k);
  const wrong = distinct(correct, [sf(x, k + 1), sf(x, Math.max(1, k - 1)), sf(x, k + 2), clean(Math.floor(x)).toString()], 3, (j) => sf(x, k + 2 + j));
  return pickAsk(rng, correct, wrong, "sigRound", { n: shown, k });
}

const SCENES = [
  { key: "price", to: 0.01 }, { key: "height", to: 0.01 }, { key: "race", to: 0.01 }, { key: "walk", to: 0.1 },
  { key: "stadium", to: 100 }, { key: "car", to: 1000 }, { key: "country", to: 1000000 }, { key: "baby", to: 0.1 },
];
const UNITS = [0.01, 0.1, 1, 100, 1000, 1000000];
const unitKey = (u: number): string => `pv.nr.${u}`;

function precision(rng: Rng): Ask {
  const s = pick(rng, SCENES);
  const correct = unitKey(s.to);
  const wrong = shuffle(rng, UNITS.filter((u) => u !== s.to)).slice(0, 3).map(unitKey);
  const labels = shuffle(rng, [correct, ...wrong]).map((k) => `§${k}`);
  return { game: "pick", payload: { options: opts(labels) }, correctId: `§${correct}`, options: opts(labels), prompt: "precision", vars: { $s: `pv.sc.${s.key}` } };
}

const stdText = (m: number, e: number): string => `${show(m)} × ${power(e)}`;

function standard(rng: Rng, l: Level, kind: "toStd" | "fromStd" | "isStd" | "compare" | "order", big: boolean): Ask {
  const exps = big || l.tier === 1 ? [3, 4, 5, 6, 7, 8, 9] : [-5, -4, -3, 3, 4, 5, 6, 7, 8];
  const mant = (): number => clean(ri(rng, 11, 99) / 10);
  const e = pick(rng, exps);
  const m = mant();
  const value = clean(m * 10 ** e);
  const plain = e >= 0 ? String(Math.round(value)) : value.toFixed(-e + 1);
  if (kind === "toStd") {
    const correct = stdText(m, e);
    const wrong = distinct(correct, [stdText(m, e + 1), stdText(m, e - 1), `${show(clean(m * 10))} × ${power(e - 1)}`, `${show(clean(m / 10))} × ${power(e + 1)}`], 3, (k) => stdText(m, e + k + 1));
    const labels = shuffle(rng, [correct, ...wrong]);
    return { game: "pick", payload: { options: opts(labels) }, correctId: correct, options: opts(labels), prompt: "stdTo", vars: { n: plain } };
  }
  if (kind === "fromStd") {
    const wrong = distinct(plain, [e >= 0 ? String(Math.round(m * 10 ** (e + 1))) : (value * 10).toFixed(-e), e >= 0 ? String(Math.round(m * 10 ** (e - 1))) : (value / 10).toFixed(-e + 2), String(clean(m * e))], 3, (k) => String(Math.round(m * 10 ** (Math.abs(e) + k + 1))));
    const labels = shuffle(rng, [plain, ...wrong]);
    return { game: "pick", payload: { options: opts(labels) }, correctId: plain, options: opts(labels), prompt: "stdFrom", vars: { s: stdText(m, e) } };
  }
  if (kind === "isStd") {
    const yes = (): { label: string; ok: boolean } => ({ label: stdText(mant(), pick(rng, exps)), ok: true });
    const no = (): { label: string; ok: boolean } => {
      const mm = pick(rng, [ri(rng, 11, 99), clean(ri(rng, 1, 9) / 10), ri(rng, 10, 90)]);
      return { label: `${show(mm)} × ${power(pick(rng, exps))}`, ok: false };
    };
    const raw = [yes(), yes(), no(), no(), no()];
    const items = shuffle(rng, [...new Map(raw.map((r) => [r.label, r])).values()]).map((r, i) => ({ id: `s${i}`, ...r }));
    const caught = items.filter((i) => i.ok).map((i) => i.id).sort();
    const good = caught.length === 0 ? [items[0]!.id] : caught;
    return {
      game: "catch",
      payload: { target: "§pv.o.std", items: items.map((i) => ({ id: i.id, label: i.label })) },
      correctId: good.join(","),
      options: uniq([good.join(","), items.map((i) => i.id).sort().join(","), "s0"]),
      prompt: "stdCatch",
      vars: {},
      rule: { kind: "all", of: good },
    };
  }
  // compare / order: two or more numbers in standard form
  const vals: { m: number; e: number; v: number }[] = [];
  const target = kind === "compare" ? 2 : byTier(l.tier, 3, 4, 4);
  while (vals.length < target) {
    const same = vals.length > 0 && rng() < 0.4;
    const ee = same ? vals[0]!.e : pick(rng, exps);
    const mm = mant();
    const v = clean(mm * 10 ** ee);
    if (!vals.some((x) => x.v === v)) vals.push({ m: mm, e: ee, v });
  }
  if (kind === "compare") {
    const [a, b] = vals as [typeof vals[number], typeof vals[number]];
    const dir = pick(rng, ["bigger", "smaller"] as const);
    const win = (dir === "bigger" ? a.v > b.v : a.v < b.v) ? "a" : "b";
    return { game: "duel", payload: { a: { label: stdText(a.m, a.e) }, b: { label: stdText(b.m, b.e) }, ask: dir, allowEqual: false }, correctId: win, options: opts(["a", "b"]), prompt: dir === "bigger" ? "swapBig" : "swapSmall", vars: {} };
  }
  const sorted = [...vals].sort((x, y) => x.v - y.v);
  const labels = sorted.map((x) => stdText(x.m, x.e));
  return {
    game: "order",
    payload: { items: opts(shuffle(rng, labels)), dir: "asc" },
    correctId: labels.join(","),
    options: uniq([labels.join(","), [...labels].reverse().join(","), shuffle(rng, labels).join(",")]),
    prompt: "orderAsc",
    vars: {},
  };
}

/** Rolls one fresh question of the activity's family. */
export function rollBlockopolis(spec: PvSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "blocks": return blocks(rng, l, spec.zeros === true);
    case "build": return build(rng, l, spec.tensOnly === true);
    case "bundle": return bundle(rng, l);
    case "tradeUp": return tradeUp(rng, l);
    case "frame": return frame(rng, l, spec.kind);
    case "towerframe": return towerFrame(rng, l);
    case "shutter": return blockShutter(rng, l);
    case "tellflash": return tellFlash(rng, l);
    case "teen": return teen(rng);
    case "digit": return digit(rng, l, spec.ask);
    case "compose": return compose(rng, l, spec.zeros === true);
    case "partition": return partition(rng, l, spec.kind);
    case "zeroPlace": return zeroPlace(rng, l);
    case "swap": return swap(rng, l, spec.kind, spec.zero === true);
    case "step": return step(rng, l, spec.units, spec.dir ?? "both", spec.ui ?? "keypad");
    case "round": return roundAsk(rng, l, spec.to, spec.kind ?? "pick");
    case "roundDec": return roundDec(rng, l);
    case "shift": return shift(rng, l, spec.ops, spec.factors, spec.ui ?? "keypad", spec.pow === true, spec.decimals === true);
    case "expanded": return expanded(rng, l, spec.dir);
    case "tenTimes": return tenTimes(rng);
    case "decimal": return decimal(rng, l, spec.ask, spec.upto);
    case "decLine": return decLine(rng, spec.step);
    case "compare": return compare(rng, l, spec.kind);
    case "order": return orderAsk(rng, l, spec.kind, spec.dir ?? "asc");
    case "powers": return powers(rng, spec.kind, spec.neg === true);
    case "sigfig": return sigfig(rng, l, spec.kind);
    case "precision": return precision(rng);
    case "standard": return standard(rng, l, spec.kind, spec.big === true);
  }
}

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollBlockopolis);
