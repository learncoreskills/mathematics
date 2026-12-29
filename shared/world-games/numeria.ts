import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, keypadAsk, minus, opts, pick, pickAsk, ri, tagWrong, wrongNumbers, type Ask, type Level } from "./common.js";
import { fruitBasket } from "./fruitbasket.js";
import { robotCount } from "./robotcount.js";
import { lastTag } from "./lasttag.js";
import { touchOnce } from "./touchonce.js";
import { dotSnap } from "./dotsnap.js";
import { fireflyFlash } from "./fireflyflash.js";
import { tenFlash } from "./tenflash.js";
import { stillSame } from "./stillsame.js";
import { emptyBasket } from "./emptybasket.js";
import { cottageSort } from "./cottagesort.js";
import { trickyRows } from "./trickyrows.js";
import { zeroGate } from "./zerogate.js";
import { numberHunt } from "./numberhunt.js";
import { numberTag } from "./numbertag.js";
import { creekTwins } from "./creektwins.js";
import { numeralSteps } from "./numtrace.js";
import { teenWrite } from "./teenwrite.js";
import { hopChant } from "./hopchant.js";
import { tensStairs } from "./tensstairs.js";
import { pairUp } from "./pairup.js";
import { makeFair } from "./makefair.js";
import { moreChute } from "./morechute.js";
import { picnic } from "./picnic.js";
import { feed } from "./feed.js";
import { leaveboat } from "./leaveboat.js";
import { bubbleTrail } from "./bubbletrail.js";
import { nextDoor } from "./nextdoor.js";
import { oneStone } from "./onestone.js";
import { frogBack } from "./frogback.js";
import { rocketCount } from "./rocket.js";
import { cardGap } from "./cardgap.js";
import { cardLine } from "./cardline.js";
import { trackFix } from "./trackfix.js";
import { beatFish } from "./beatfish.js";
import { crownFix } from "./crownfix.js";
import { crocMouth } from "./crocmouth.js";
import { leafDucks } from "./leafducks.js";
import { marbleBag } from "./marblebag.js";
import { splitStick } from "./splitstick.js";
import { turtleRaft } from "./turtleraft.js";
import { twoHands } from "./twohands.js";
import { paintBoats } from "./colournth.js";
import { duckSigns } from "./ducksigns.js";
import { raceJudge } from "./racejudge.js";
import { signFix } from "./signfix.js";
import { worldGameDefiner } from "./defineGame.js";

// Numeria (number sense): rivers, bridges and mountains that are number lines. One generator per family.

export type NsSpec =
  | { world: "ns"; family: "nextdoor" }
  | { world: "ns"; family: "onestone" }
  | { world: "ns"; family: "frogback" }
  | { world: "ns"; family: "rocket" }
  | { world: "ns"; family: "cardline" }
  | { world: "ns"; family: "beatfish" }
  | { world: "ns"; family: "crownfix" }
  | { world: "ns"; family: "crocmouth" }
  | { world: "ns"; family: "splitstick" }
  | { world: "ns"; family: "turtleraft" }
  | { world: "ns"; family: "twohands" }
  | { world: "ns"; family: "paintboats" }
  | { world: "ns"; family: "ducksigns" }
  | { world: "ns"; family: "racejudge" }
  | { world: "ns"; family: "signfix" }
  | { world: "ns"; family: "trackfix" }
  | { world: "ns"; family: "cardgap" }
  | { world: "ns"; family: "leafducks" }
  | { world: "ns"; family: "marblebag" }
  | { world: "ns"; family: "bubbletrail" }
  | { world: "ns"; family: "robotcount" }
  | { world: "ns"; family: "lasttag" }
  | { world: "ns"; family: "touchonce" }
  | { world: "ns"; family: "dotsnap" }
  | { world: "ns"; family: "fireflyflash" }
  | { world: "ns"; family: "tenflash" }
  | { world: "ns"; family: "stillsame" }
  | { world: "ns"; family: "emptybasket" }
  | { world: "ns"; family: "zerogate" }
  | { world: "ns"; family: "numberhunt" }
  | { world: "ns"; family: "numbertag" }
  | { world: "ns"; family: "creektwins" }
  | { world: "ns"; family: "numtrace" }
  | { world: "ns"; family: "teenwrite" }
  | { world: "ns"; family: "hopchant" }
  | { world: "ns"; family: "tensstairs" }
  | { world: "ns"; family: "pairup" }
  | { world: "ns"; family: "makefair" }
  | { world: "ns"; family: "morechute" }
  | { world: "ns"; family: "picnic" }
  | { world: "ns"; family: "cottagesort" }
  | { world: "ns"; family: "trickyrows" }
  | { world: "ns"; family: "fruitbasket" }
  | { world: "ns"; family: "count"; frame?: boolean }
  | { world: "ns"; family: "give" }
  | { world: "ns"; family: "feed" }
  | { world: "ns"; family: "boat" }
  | { world: "ns"; family: "more"; ask?: "bigger" | "smaller" | "either"; equal?: boolean; dots?: boolean }
  | { world: "ns"; family: "show"; zero?: boolean }
  | { world: "ns"; family: "twin"; kind: "same" | "first" }
  | { world: "ns"; family: "next"; steps: number[]; dir?: "up" | "down" | "both"; mid?: boolean; type?: boolean; through0?: boolean }
  | { world: "ns"; family: "neighbour"; deltas: number[] }
  | { world: "ns"; family: "order"; kind: "int" | "neg" | "rat"; dir?: "asc" | "desc"; /** Overrides the continent's biggest number (kind "int"). */ max?: number }
  | { world: "ns"; family: "sign" }
  | { world: "ns"; family: "line"; neg?: boolean; rational?: boolean }
  | { world: "ns"; family: "readLine"; rational?: boolean }
  | { world: "ns"; family: "words"; dir: "toDigits" | "toWords" | "pick" | "expanded" | /** 3-digit numbers, "pick" or "expanded". */ "mixed" }
  | { world: "ns"; family: "roman"; max: number; dir?: "toNum" | "toRoman"; clock?: boolean }
  | { world: "ns"; family: "oddEven" }
  | { world: "ns"; family: "signed"; kind: "walk" | "gap" | "dist" | "add" | "sub" | "mul" | "div" | "mixed" | "mulSign"; ui?: "keypad" | "pick" }
  | { world: "ns"; family: "round"; to?: number }
  | { world: "ns"; family: "mid"; between?: boolean }
  | { world: "ns"; family: "kin"; kind: "sort" | "catch" }
  | { world: "ns"; family: "ladder" }
  | { world: "ns"; family: "place"; /** Overrides the continent's digit count. */ digits?: number }
  | { world: "ns"; family: "lakh" }
  | { world: "ns"; family: "bond" }
  | { world: "ns"; family: "estimate" }
  | { world: "ns"; family: "story"; op: "add" | "sub" | "both" }
  | { world: "ns"; family: "ordinal" };

const THINGS = ["🍎", "🐟", "🌰", "🍄", "⭐", "🐞", "🍪", "🎈"];
const FRIENDS = ["🐶", "🐱", "🐰", "🐸", "🦊", "🐼", "🐵", "🦁", "🐯", "🐮"];

/** Biggest number a continent works with, by tier. */
const MAX: number[][] = [
  [5, 10, 20],
  [20, 50, 100],
  [100, 500, 1000],
  [1000, 5000, 10000],
  [100000, 1000000, 1000000],
  [1000000, 10000000, 1000000000],
  [20, 50, 100],
];
const maxOf = ({ lv, tier }: Level): number => MAX[lv]![Math.min(tier, 3) - 1]!;

/** A random whole number in 1..max with a random number of digits (so small and big both appear). */
function bigNumber(rng: Rng, max: number, minDigits = 1): number {
  const digits = String(max).length;
  const d = ri(rng, Math.min(minDigits, digits), digits);
  const hi = d === digits ? max : 10 ** d - 1;
  return ri(rng, 10 ** (d - 1) === 1 ? 1 : 10 ** (d - 1), hi);
}

/** `k` distinct numbers that look alike (they share leading digits), all in 0..max. */
function lookAlikes(rng: Rng, max: number, k: number): number[] {
  const out = new Set<number>();
  const digits = Math.max(1, String(max).length - (max >= 100 ? 0 : 0));
  const base = ri(rng, Math.max(1, 10 ** (digits - 1)), max);
  out.add(base);
  const unit = Math.max(1, 10 ** Math.max(0, digits - 3));
  for (let tries = 0; out.size < k && tries < 80; tries++) {
    const v = base + ri(rng, -9, 9) * unit * pick(rng, [1, 1, 10]);
    if (v >= 0 && v <= max) out.add(v);
  }
  for (let v = base + 1; out.size < k; v++) if (v <= max) out.add(v);
  return shuffle(rng, [...out]);
}

function count(rng: Rng, l: Level, frame: boolean): Ask {
  const max = frame ? 10 : l.lv === 0 ? byTier(l.tier, 5, 10, 20) : 30;
  const n = ri(rng, 1, max);
  const emoji = pick(rng, THINGS);
  const wrong = wrongNumbers(rng, n, [n + 1, n - 1, n + 2, n - 2], 3, 2, (x) => x >= 0 && x <= max + 2);
  return pickAsk(rng, n, wrong, "count", {}, { kind: "dots", count: n, emoji, ...(frame && { per: 5 }) });
}

function give(rng: Rng, l: Level): Ask {
  const n = ri(rng, 1, byTier(l.tier, 4, 7, 10));
  const emoji = pick(rng, THINGS);
  const correct = Array<number>(n).fill(1).join(",");
  return {
    game: "tray",
    payload: { pieces: [{ id: "1", label: "1", value: 1, emoji }], target: n, showTotal: l.tier < 3, cap: n + 2 },
    correctId: correct,
    options: opts([correct, Array<number>(n + 1).fill(1).join(","), Array<number>(Math.max(1, n - 1)).fill(1).join(",")]),
    prompt: "give",
    vars: { n },
    rule: { kind: "tray", target: n },
  };
}

function more(rng: Rng, l: Level, ask: "bigger" | "smaller" | "either", equal: boolean, dots: boolean): Ask {
  const max = dots ? byTier(l.tier, 5, 8, 10) : maxOf(l);
  const isEqual = equal && rng() < 0.25;
  let a: number;
  let b: number;
  if (dots) {
    a = ri(rng, 1, max);
    b = isEqual ? a : ri(rng, 1, max);
  } else {
    [a, b] = lookAlikes(rng, max, 2) as [number, number];
    if (isEqual) b = a;
  }
  if (!isEqual && a === b) b = a === max ? a - 1 : a + 1;
  const dir = ask === "either" ? pick(rng, ["bigger", "smaller"] as const) : ask;
  const win = a === b ? "eq" : (dir === "bigger" ? a > b : a < b) ? "a" : "b";
  const emoji = pick(rng, THINGS);
  const side = (n: number) => ({ label: String(n), ...(dots && { picture: { kind: "dots", count: n, emoji } }) });
  return {
    game: "duel",
    payload: { a: side(a), b: side(b), ask: dir, allowEqual: equal },
    correctId: win,
    options: opts(["a", "b", "eq"]),
    prompt: dir === "bigger" ? "moreBig" : "moreSmall",
    vars: {},
  };
}

function show(rng: Rng, l: Level, zero: boolean): Ask {
  const max = byTier(l.tier, 5, 8, 10);
  const n = zero ? 0 : ri(rng, 1, max);
  const emoji = pick(rng, THINGS);
  const wrong = wrongNumbers(rng, n, zero ? [1, 2, 3] : [n + 1, n - 1, n + 2], 3, 2, (x) => x >= (zero ? 1 : 0) && x <= max + 2 && (zero || x !== 0 || rng() < 0.3));
  const group = (k: number): string => (k === 0 ? "🧺" : emoji.repeat(k));
  return pickAsk(rng, n, wrong, "show", { n }, undefined, (v) => group(Number(v)));
}

function twin(rng: Rng, l: Level, kind: "same" | "first"): Ask {
  const n = ri(rng, kind === "first" ? 10 : 1, kind === "first" ? 20 : byTier(l.tier, 9, 12, 20));
  if (kind === "first") {
    const first = String(n)[0]!;
    const wrong = [...new Set(["0", "1", "2", "3", "4", "5"].filter((d) => d !== first))].slice(0, 3);
    return pickAsk(rng, first, wrong, "writeFirst", { n });
  }
  const mirror = Number(String(n).split("").reverse().join(""));
  const wrong = wrongNumbers(rng, n, [mirror, n + 1, n - 1, n + 10], 3, 3, (x) => x >= 0 && x <= 20);
  return pickAsk(rng, n, wrong, "twin", { n }, { kind: "text", text: String(n) });
}

function next(rng: Rng, l: Level, steps: number[], dir: "up" | "down" | "both", mid: boolean, type: boolean, through0: boolean): Ask {
  const s = pick(rng, steps);
  const cap = l.lv === 0 ? 30 : l.lv === 1 ? 120 : maxOf(l);
  const down = dir === "down" || (dir === "both" && rng() < 0.5);
  const delta = down ? -s : s;
  const offset = rng() < 0.4 ? ri(rng, 0, s - 1) : 0;
  let start: number;
  if (through0 && down) start = ri(rng, 1, 3) * s + ri(rng, 0, s - 1);
  else if (down) start = 4 * s + ri(rng, 0, Math.max(0, Math.floor((cap - 4 * s) / s))) * s + offset;
  else start = ri(rng, 0, Math.max(0, Math.floor((cap - 4 * s) / s))) * s + offset;
  let seq = [0, 1, 2, 3, 4].map((i) => start + i * delta);
  const hole = mid ? ri(rng, 1, 3) : 4;
  // F-2026-12-18-1106: counting by ones, half the questions put the blank right after a rollover (39 then 40, or 40 then 39),
  // where the carry slips live; the other half keep the plain run.
  const roll = s === 1 && !through0 && !type && rng() < 0.5;
  if (roll) {
    const tens = ri(rng, 1, Math.max(1, Math.floor(cap / 10)));
    const first = (down ? tens * 10 - 1 : tens * 10) - delta * hole;
    seq = [0, 1, 2, 3, 4].map((i) => first + i * delta);
  }
  const shown = seq.map((v, i) => (i === hole ? "?" : minus(v)));
  const answer = seq[hole]!;
  const picture = { kind: "text", text: mid ? shown.join(", ") : shown.slice(0, 5).join(", ") };
  const vars = { s };
  if (type) return { ...keypadAsk(rng, answer, "nextType", vars, shown.join(", "), { neg: seq.some((v) => v < 0), spread: s + 1 }) };
  const allowed = (x: number): boolean => (through0 ? true : x >= 0);
  // The classic slip: from the term before, count on by one instead of by the step.
  // F-2026-12-18-0502: at a step of 100 the realistic slip is a hop of ten, so that is the decoy (and its tag) there.
  const slipSize = s === 100 ? 10 : 1;
  const slipTag = s === 100 ? "counted-by-tens" : "counted-by-ones";
  const byOnes = answer - delta + Math.sign(delta) * slipSize;
  const others = wrongNumbers(rng, answer, [answer + s, answer - s, answer + 1, answer - 1, answer + 10, answer - 10], 4, s + 1, allowed).filter((x) => x !== byOnes);
  const wrong = (byOnes !== answer && allowed(byOnes) ? [byOnes, ...others] : others).slice(0, 3);
  const ask = pickAsk(rng, answer, wrong, mid ? "nextMissing" : down ? "nextDown" : "nextUp", vars, picture, (v) => minus(Number(v)));
  // Tag the slip (when the step is above 1, byOnes is a different number) so the shell can say why it is not the next hop.
  const slips: [string, string][] = byOnes !== answer && allowed(byOnes) ? [[minus(byOnes), slipTag]] : [];
  // F-2026-12-18-1106: past a nine the tens (39 then 30) or the ones (39 then 49) are left behind; back past a ten (40 then 30) it is a hop of ten.
  if (s === 1 && !down && answer >= 10 && answer % 10 === 0) slips.push([String(answer - 10), "rollover-tens-kept"], [String(answer + 9), "rollover-ones-kept"]);
  if (s === 1 && down && answer >= 9 && answer % 10 === 9) slips.push([String(answer - 9), "rollover-by-ten"]);
  return slips.length > 0 ? tagWrong(ask, slips) : ask;
}

function neighbour(rng: Rng, l: Level, deltas: number[]): Ask {
  const d = pick(rng, deltas);
  const max = Math.min(maxOf(l), 120);
  const n = ri(rng, d < 0 ? -d : 0, Math.max(d < 0 ? -d : 0, max - (d > 0 ? d : 0)));
  const answer = n + d;
  const wrong = wrongNumbers(rng, answer, [n - d, n + 1, n - 1, n + 10, n - 10], 3, 3, (x) => x >= 0);
  const key = d === 1 ? "oneMore" : d === -1 ? "oneLess" : d === 10 ? "tenMore" : "tenLess";
  return pickAsk(rng, answer, wrong, key, { n });
}

/** A rational shown as text, with its value. */
function rational(rng: Rng): { label: string; value: number } {
  const kind = pick(rng, ["int", "dec", "frac", "negdec", "negfrac"] as const);
  if (kind === "int") {
    const v = ri(rng, -5, 5);
    return { label: minus(v), value: v };
  }
  if (kind === "dec" || kind === "negdec") {
    const v = ri(rng, 1, 49) / 10;
    return { label: kind === "dec" ? String(v) : `−${v}`, value: kind === "dec" ? v : -v };
  }
  const d = pick(rng, [2, 3, 4, 5, 8]);
  const n = ri(rng, 1, d * 2 - 1);
  return { label: `${kind === "negfrac" ? "−" : ""}${n}/${d}`, value: (kind === "negfrac" ? -1 : 1) * (n / d) };
}

function order(rng: Rng, l: Level, kind: "int" | "neg" | "rat", dir: "asc" | "desc", max = maxOf(l)): Ask {
  const k = byTier(l.tier, 3, 4, 5);
  let items: { label: string; value: number }[] = [];
  for (let tries = 0; tries < 200 && items.length < k; tries++) {
    let cand: { label: string; value: number };
    if (kind === "rat") cand = rational(rng);
    else if (kind === "neg") {
      const v = ri(rng, -(l.lv >= 5 ? 20 : 10), l.lv >= 5 ? 20 : 10);
      cand = { label: minus(v), value: v };
    } else {
      const v = l.tier >= 2 && l.lv >= 2 ? lookAlikes(rng, max, 1)[0]! : bigNumber(rng, max);
      cand = { label: String(v), value: v };
    }
    if (!items.some((i) => Math.abs(i.value - cand.value) < 1e-9)) items.push(cand);
  }
  if (kind === "int" && l.tier >= 2 && l.lv >= 2) {
    const group = lookAlikes(rng, max, k);
    items = group.map((v) => ({ label: String(v), value: v }));
  }
  const sorted = [...items].sort((a, b) => (dir === "asc" ? a.value - b.value : b.value - a.value));
  const labels = items.map((i) => i.label);
  const reversed = [...sorted].reverse().map((i) => i.label).join(",");
  const ask: Ask = {
    game: "order",
    payload: { items: opts(shuffle(rng, labels)), dir },
    correctId: sorted.map((i) => i.label).join(","),
    options: opts([sorted.map((i) => i.label).join(","), reversed, shuffle(rng, sorted).map((i) => i.label).join(",")]),
    prompt: dir === "asc" ? "orderAsc" : "orderDesc",
    vars: {},
  };
  // The reversed row is the "wrong end first" slip: tag it so a game that opts in can say why.
  return tagWrong(ask, [[reversed, `order-reversed-${dir}`]]);
}

function sign(rng: Rng, l: Level): Ask {
  const max = maxOf(l);
  const [a, b] = lookAlikes(rng, max, 2);
  const eq = rng() < 0.2 && l.tier >= 2;
  const x = a!;
  const y = eq ? x : b!;
  const answer = x < y ? "<" : x > y ? ">" : "=";
  return pickAsk(rng, answer, ["<", ">", "="].filter((s) => s !== answer), "sign", {}, { kind: "text", text: `${x}   ?   ${y}` });
}

/** Evenly spaced scale for a continent: 11 ticks from 0. */
function scaleFor(l: Level): { step: number } {
  const steps = [1, 10, 100, 1000, 100000, 100000000, 1];
  return { step: l.lv === 4 ? byTier(l.tier, 1000, 100000, 100000) : l.lv === 5 ? byTier(l.tier, 100000, 1000000, 100000000) : steps[l.lv]! };
}

function line(rng: Rng, l: Level, neg: boolean, rational_: boolean): Ask {
  let ticks: number[];
  if (rational_) ticks = Array.from({ length: 13 }, (_, i) => -3 + i * 0.5);
  else if (neg) ticks = Array.from({ length: 11 }, (_, i) => -10 + i * 2);
  else ticks = Array.from({ length: 11 }, (_, i) => i * scaleFor(l).step);
  const idx = ri(rng, 1, ticks.length - 2);
  const label = (v: number): string => minus(Math.round(v * 10) / 10);
  const ask: Ask = {
    game: "hop",
    payload: { ticks: ticks.map((v) => ({ id: label(v), label: label(v) })), start: rational_ || neg ? Math.floor(ticks.length / 2) : 0 },
    correctId: label(ticks[idx]!),
    options: opts([label(ticks[idx]!), label(ticks[idx - 1]!), label(ticks[idx + 1]!)]),
    prompt: "hop",
    vars: { n: label(ticks[idx]!) },
  };
  // The ticks either side of the right one are a miscount by one tick: tagged so a game that opts in can say why.
  return tagWrong(ask, [[label(ticks[idx - 1]!), "tick-neighbour"], [label(ticks[idx + 1]!), "tick-neighbour"]]);
}

function readLine(rng: Rng, l: Level, rational_: boolean): Ask {
  const ticks = rational_ ? Array.from({ length: 13 }, (_, i) => -3 + i * 0.5) : Array.from({ length: 11 }, (_, i) => i * scaleFor(l).step);
  const marker = ri(rng, 1, ticks.length - 2);
  const label = (v: number): string => minus(Math.round(v * 10) / 10);
  const shownTicks = ticks.map((v, i) => ({ label: i === 0 || i === ticks.length - 1 || i === (ticks.length - 1) / 2 ? label(v) : "" }));
  const answer = ticks[marker]!;
  const near = [ticks[marker - 1]!, ticks[marker + 1]!, ticks[Math.min(ticks.length - 1, marker + 2)]!, ticks[Math.max(0, marker - 2)]!];
  const wrong = [...new Set(near.filter((v) => v !== answer))].slice(0, 3);
  const ask = pickAsk(rng, answer, wrong, "readLine", {}, { kind: "line", ticks: shownTicks, marker }, (v) => label(Number(v)));
  // The ticks either side of the marker are a miscount by one tick: tagged so a game that opts in can say why.
  return tagWrong(ask, [[label(ticks[marker - 1]!), "tick-neighbour"], [label(ticks[marker + 1]!), "tick-neighbour"]]);
}

/** A 3-digit number read from its words or its expanded form; every option is a 3-digit number. */
function wordsOrExpanded(rng: Rng, l: Level): Ask {
  const roll = rng();
  const expanded = roll < 1 / 3;
  const toExpanded = roll >= 2 / 3;
  let n = ri(rng, 100, byTier(l.tier, 499, 999, 999));
  // A whole hundred has one part only, so its expanded form would be the answer itself.
  if ((expanded || toExpanded) && n % 100 === 0) n += ri(rng, 1, 99);
  // Numbers such as 110 or 220 have too few place-value slips, so number-to-expanded questions choose another number.
  for (let tries = 0; toExpanded && tries < 100 && placeValueSlips(n).length < 3; tries++) {
    n = ri(rng, 100, byTier(l.tier, 499, 999, 999));
    if (n % 100 === 0) n += ri(rng, 1, 99);
  }
  const [h, t, o] = String(n).split("").map(Number) as [number, number, number];
  const near = [h * 100 + o * 10 + t, t * 100 + h * 10 + o, n + 1, n - 1, n + 10, n - 10, n + 100, n - 100];
  // The tens-and-ones swap (305 read as 350) is the key slip, so it is always offered when it differs from the answer.
  const swapped = h * 100 + o * 10 + t;
  const forced = swapped !== n ? [swapped] : [];
  const wrong = [...forced, ...wrongNumbers(rng, n, near.filter((x) => x !== swapped), 3 - forced.length, 10, (x) => x >= 100 && x <= 999)];
  // The tens-and-ones swap is tagged (it is always offered above) so a game that opts in can say why it is not the number.
  // F-2026-12-18-0502: in the expanded-form questions "which digit comes first" is ambiguous, so they point to the place instead.
  const swapTag = (tag: string): [number, string][] => (swapped !== n ? [[swapped, tag]] : []);
  if (!expanded && !toExpanded) return tagWrong(pickAsk(rng, n, wrong, "whichWord", { w: `⟦w:${n}⟧` }), swapTag("digits-swapped"));
  const expand = (a: number, b: number, c: number): string => [a, b, c].filter((part) => part > 0).join(" + ");
  if (expanded) return tagWrong(pickAsk(rng, n, wrong, "expandedPick", {}, { kind: "text", text: expand(h * 100, t * 10, o) }), swapTag("place-swapped"));
  // Number to expanded form (352 = 300 + 50 + 2). Every distractor puts the same digits in the wrong places (a place-value slip),
  // so they test place value, not nearness. Enough patterns exist for every 3-digit number, so no near-number fallback is needed.
  const answer = expand(h * 100, t * 10, o);
  const swapAnswer = swapped !== n ? expand(h * 100, o * 10, t) : "";
  const others = placeValueSlips(n).filter(([v]) => v !== swapped).map(([, s]) => s);
  const distractors = [...(swapAnswer ? [swapAnswer] : []), ...shuffle(rng, others)].slice(0, 3);
  return tagWrong(pickAsk(rng, answer, distractors, "expandedOf", { n }), swapAnswer ? [[swapAnswer, "place-swapped"]] : []);
}

/** Expanded forms of the same digits put in the wrong places (352 -> 300 + 5 + 2), one per distinct 3-digit value other than n. */
function placeValueSlips(n: number): [number, string][] {
  const [h, t, o] = String(n).split("").map(Number) as [number, number, number];
  const byValue = new Map<number, string>();
  for (const [a, b, c] of [
    [h * 100, o * 10, t], [h * 100, t, o], [h * 100, t * 10, o * 10], [t * 100, h * 10, o],
    [h * 100, t * 100, o], [h * 100, t * 10, o * 100], [o * 100, t * 10, h], [o * 100, h * 10, t], [t * 100, o * 10, h],
  ] as [number, number, number][]) {
    const v = a + b + c;
    if (v >= 100 && v <= 999 && v !== n && !byValue.has(v)) byValue.set(v, [a, b, c].filter((part) => part > 0).join(" + "));
  }
  return [...byValue];
}

function words(rng: Rng, l: Level, dir: "toDigits" | "toWords" | "pick" | "expanded" | "mixed"): Ask {
  if (dir === "mixed") return wordsOrExpanded(rng, l);
  const max = l.lv <= 1 ? 20 : Math.min(maxOf(l), l.lv === 5 ? 9999999999 : 999999);
  const n = l.lv <= 1 ? ri(rng, 0, 20) : bigNumber(rng, max, l.lv <= 2 ? 2 : Math.min(4, String(max).length));
  const wrong = wrongNumbers(rng, n, [n + 1, n - 1, n + 10, n - 10, n + 100, n * 10, Math.floor(n / 10) * 10 + (n % 10 === 0 ? 5 : 0)], 3, 10, (x) => x >= 0);
  const swapDigits = (v: number): number => {
    const s = String(v);
    return s.length > 1 ? Number(s.slice(1) + s[0]) : v + 1;
  };
  if (dir === "toDigits") {
    const ask = keypadAsk(rng, n, "typeWord", { w: `⟦w:${n}⟧` }, `⟦w:${n}⟧`, { maxLen: 12 });
    // The missing placeholder zero (305 typed as 35): the number with one zero dropped, tagged so a game that opts in can say why.
    return n >= 10 && String(n).includes("0") ? tagWrong(ask, [[Number(String(n).replace("0", "")), "zero-missing"]]) : ask;
  }
  if (dir === "toWords") {
    const alt = [...new Set([...wrong, swapDigits(n)].filter((v) => v !== n))].slice(0, 3);
    const ask = pickAsk(rng, `⟦w:${n}⟧`, alt.map((v) => `⟦w:${v}⟧`), "sayNumber", { n }, { kind: "text", text: String(n) });
    // The digit-swap decoy is tagged so the shell can say why (a single digit has no swap: swapDigits only adds one there).
    return n >= 10 && swapDigits(n) !== n ? tagWrong(ask, [[`⟦w:${swapDigits(n)}⟧`, "digits-swapped"]]) : ask;
  }
  if (dir === "expanded") {
    const digits = String(n).split("");
    const parts = digits.map((d, i) => (d === "0" ? null : `${d}${"0".repeat(digits.length - 1 - i)}`)).filter((x): x is string => x !== null);
    return pickAsk(rng, n, wrong, "expandedPick", {}, { kind: "text", text: parts.join(" + ") });
  }
  return pickAsk(rng, n, [...wrong.slice(0, 2), swapDigits(n) === n ? wrong[2]! : swapDigits(n)], "whichWord", { w: `⟦w:${n}⟧` });
}

function toRoman(n: number): string {
  const table: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let rest = n;
  return table.reduce((s, [v, r]) => {
    while (rest >= v) {
      s += r;
      rest -= v;
    }
    return s;
  }, "");
}

const ROMAN_VALUE: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

/** F-2026-12-18-0701: the numeral's letters added up with no subtracting (IV -> 6, IX -> 11). */
const romanAdded = (r: string): number => [...r].reduce((s, c) => s + ROMAN_VALUE[c]!, 0);

/** The value of the numeral spelled with its letters in reverse order (IX -> XI = 11), or undefined when that is not a real numeral. */
function romanReversed(r: string): number | undefined {
  const rev = [...r].reverse().join("");
  const v = [...rev].reduce((s, c, i, a) => s + (i + 1 < a.length && ROMAN_VALUE[c]! < ROMAN_VALUE[a[i + 1]!]! ? -ROMAN_VALUE[c]! : ROMAN_VALUE[c]!), 0);
  return v > 0 && toRoman(v) === rev ? v : undefined;
}

/** F-2026-12-18-9301: the numeral written with every letter added and nothing taken away (4 -> IIII, 9 -> VIIII, 40 -> XXXX). */
function toRomanAdditive(n: number): string {
  const table: [number, string][] = [[1000, "M"], [500, "D"], [100, "C"], [50, "L"], [10, "X"], [5, "V"], [1, "I"]];
  let rest = n;
  return table.reduce((s, [v, r]) => {
    while (rest >= v) {
      s += r;
      rest -= v;
    }
    return s;
  }, "");
}

/**
 * F-2026-12-18-9301: a picture strip of the letters this game can use and what each is worth ("I = 1 · V = 5 · X = 10"), the
 * picture behind the "small before big: take away" hints. It lists letters only, never a numeral like IV, so it names no answer.
 */
function romanStrip(top: number): { kind: "text"; text: string } {
  const used = new Set<string>();
  for (let k = 1; k <= top; k++) for (const c of toRoman(k)) used.add(c);
  const letters = Object.keys(ROMAN_VALUE).filter((c) => used.has(c));
  return { kind: "text", text: letters.map((c) => `${c} = ${ROMAN_VALUE[c]}`).join("   ·   ") };
}

function roman(rng: Rng, l: Level, max: number, dir: "toNum" | "toRoman" | undefined, clock = false): Ask {
  const top = byTier(l.tier, Math.min(max, 12), Math.min(max, 39), max);
  const n = ri(rng, 1, top);
  const near = [n + 1, n - 1, n + 4, n - 4, n + 5, n - 5, n + 10].filter((v) => v >= 1 && v <= Math.max(top, 12));
  const wrong = wrongNumbers(rng, n, near, 3, 5, (v) => v >= 1);
  const toNum = dir === "toNum" || (dir === undefined && rng() < 0.5);
  const strip = romanStrip(top);
  const reversed = romanReversed(toRoman(n));
  const reversedOk = reversed !== undefined && reversed !== n && reversed <= max;
  if (toNum) {
    // Two slips are tagged so a game that opts in can say why: the letters all added up (IV read as 6; the small letter
    // before a big one is taken away), and the letters read in reverse order (XI read as 9). Same value: the first tag wins.
    const added = romanAdded(toRoman(n));
    const slips: [number, string][] = [];
    if (added !== n && added <= max) slips.push([added, "added-not-subtracted"]);
    if (reversedOk && reversed !== added) slips.push([reversed, "digits-reversed"]);
    return tagWrong(pickAsk(rng, n, wrong, "romanToNum", { r: toRoman(n) }, strip), slips);
  }
  // Writing: the letters all added (IIII for 4) is the same slip as reading IV as 6. VI for 4 is the reversed-letters slip
  // (VI is the real numeral for 6), and it is also a plausible additive value (5 + 1): it stays tagged digits-reversed on purpose,
  // since one wrong answer carries one tag. A numeral with nothing to subtract (3, 5, 10) has no additive decoy.
  const additive = toRomanAdditive(n);
  const writeSlips: [string, string][] = [];
  if (reversedOk) writeSlips.push([toRoman(reversed), "digits-reversed"]);
  // F-2026-12-18-9402: real clock faces write 4 as IIII, so on the clock game that one decoy gets its own reason (clock-iiii).
  if (additive !== toRoman(n)) writeSlips.push([additive, clock && n === 4 ? "clock-iiii" : "added-not-subtracted"]);
  return tagWrong(pickAsk(rng, toRoman(n), wrong.map(toRoman), "romanToRoman", { n }, strip), writeSlips);
}

function oddEven(rng: Rng, l: Level): Ask {
  const k = byTier(l.tier, 4, 5, 6);
  const max = Math.max(20, maxOf(l));
  const set = new Set<number>();
  while (set.size < k) set.add(ri(rng, 1, Math.min(max, 999)));
  const nums = [...set];
  if (!nums.some((n) => n % 2 === 0)) nums[0] = nums[0]! + 1;
  if (!nums.some((n) => n % 2 === 1)) nums[1] = nums[1]! + 1;
  const bins = [{ id: "odd", label: "§o.odd", icon: "1️⃣" }, { id: "even", label: "§o.even", icon: "2️⃣" }];
  // A decoy is the whole sorting with some numbers in the wrong bin. `sorting(slipped)` puts exactly those numbers in the other bin.
  const sorting = (slipped: number[]): string => nums.map((n) => `${n}=${(n % 2 === 0) !== slipped.includes(n) ? "even" : "odd"}`).join(",");
  const answer = sorting([]);
  // Three slips are tagged so a game that opts in can say why, each only when it really flips a number (a slip that flips none is
  // no decoy): a ten called odd (10, 20, 30), a number judged by its first digit (27 called even; needs 2+ digits), and a
  // three-digit number judged by its middle digit. A ten is left to the first slip. Same sorting from two slips: the first wins.
  const ends0 = (n: number): boolean => n >= 10 && n % 10 === 0;
  const digit = (n: number, at: number): number => Number(String(n)[at]);
  const slips: [string, number[]][] = [
    ["ten-ending-odd", nums.filter(ends0)],
    ["first-digit-judged", nums.filter((n) => n >= 10 && !ends0(n) && digit(n, 0) % 2 !== n % 2)],
    ["middle-digit-judged", nums.filter((n) => n >= 100 && !ends0(n) && digit(n, 1) % 2 !== n % 2)],
  ];
  const tagged: [string, string][] = [];
  for (const [tag, flipped] of slips) {
    const wrong = sorting(flipped);
    if (flipped.length > 0 && !tagged.some(([value]) => value === wrong)) tagged.push([wrong, tag]);
  }
  // Fill up to two wrong options with one number in the wrong bin (an untagged slip of the hand): never all odd or all even.
  const wrongs = tagged.map(([value]) => value);
  for (const n of shuffle(rng, nums)) {
    if (wrongs.length >= 2) break;
    const single = sorting([n]);
    if (!wrongs.includes(single)) wrongs.push(single);
  }
  return tagWrong(
    {
      game: "sort",
      payload: { items: nums.map((n) => ({ id: String(n), label: String(n) })), bins },
      correctId: answer,
      options: opts(shuffle(rng, [answer, ...wrongs])),
      prompt: "oddEven",
      vars: {},
    },
    tagged,
  );
}

function signedAsk(rng: Rng, l: Level, kind: string, ui: "keypad" | "pick"): Ask {
  const span = byTier(l.tier, 6, 9, 12);
  const nz = (): number => {
    const v = ri(rng, 1, span) * (rng() < 0.5 ? -1 : 1);
    return v;
  };
  const wrap = (v: number): string => (v < 0 ? `(${minus(v)})` : String(v));
  let expr: string;
  let answer: number;
  let prompt = "signedEval";
  let vars: Record<string, string | number> = {};
  switch (kind) {
    case "walk": {
      const start = ri(rng, -span, span);
      const change = ri(rng, 2, span) * (rng() < 0.5 ? -1 : 1);
      answer = start + change;
      expr = `${minus(start)} ${change < 0 ? "−" : "+"} ${Math.abs(change)}`;
      prompt = "tempWalk";
      vars = { start: minus(start), change: Math.abs(change), $dir: change < 0 ? "o.colder" : "o.warmer" };
      break;
    }
    case "gap": {
      const a = ri(rng, -span, -1);
      const b = ri(rng, 1, span);
      answer = b - a;
      expr = `${minus(a)} → ${minus(b)}`;
      prompt = "tempGap";
      vars = { a: minus(a), b: minus(b) };
      break;
    }
    case "dist": {
      const a = nz();
      answer = Math.abs(a);
      expr = `|${minus(a)}|`;
      prompt = "distZero";
      vars = { a: minus(a) };
      break;
    }
    case "add": {
      const a = nz();
      const b = nz();
      answer = a + b;
      expr = `${wrap(a)} + ${wrap(b)}`;
      break;
    }
    case "sub": {
      const a = nz();
      const b = nz();
      answer = a - b;
      expr = `${wrap(a)} − ${wrap(b)}`;
      break;
    }
    case "mul": {
      const a = nz();
      const b = nz();
      answer = a * b;
      expr = `${wrap(a)} × ${wrap(b)}`;
      break;
    }
    case "div": {
      const b = nz();
      const q = nz();
      answer = q;
      expr = `${wrap(b * q)} ÷ ${wrap(b)}`;
      break;
    }
    case "mulSign": {
      const a = nz();
      const b = nz();
      const positive = a * b > 0;
      return pickAsk(rng, positive ? "+" : "−", [positive ? "−" : "+"], "signOf", {}, { kind: "text", text: `${wrap(a)} × ${wrap(b)}` });
    }
    default: {
      const a = nz();
      const b = nz();
      const c = ri(rng, -span, span);
      answer = a * b + c;
      expr = `${wrap(a)} × ${wrap(b)} ${c < 0 ? "−" : "+"} ${Math.abs(c)}`;
    }
  }
  if (ui === "keypad") return keypadAsk(rng, answer, prompt, vars, `${expr} = ?`, { neg: true, spread: 5, ...(kind === "walk" || kind === "gap" ? { suffix: "°" } : {}) });
  const wrong = wrongNumbers(rng, answer, [-answer, answer + 2, answer - 2, answer + 1, answer - 1], 3, 4);
  return pickAsk(rng, answer, wrong, prompt, vars, { kind: "text", text: expr }, (v) => minus(Number(v)));
}

function roundAsk(rng: Rng, l: Level, to: number | undefined): Ask {
  const unit = to ?? (l.lv <= 2 ? 10 : l.lv === 3 ? byTier(l.tier, 10, 100, 1000) : byTier(l.tier, 1000, 10000, 100000));
  const n = ri(rng, unit * 2, unit * (l.lv >= 5 ? 99 : 40)) + (rng() < 0.5 ? 0 : 0);
  const adj = n % unit === unit / 2 ? n + 1 : n;
  const answer = Math.round(adj / unit) * unit;
  const wrong = [...new Set([answer + unit, answer - unit, Math.floor(adj / unit) * unit === answer ? Math.ceil(adj / unit) * unit : Math.floor(adj / unit) * unit].filter((v) => v !== answer && v >= 0))];
  while (wrong.length < 3) wrong.push(answer + unit * (wrong.length + 2));
  return pickAsk(rng, answer, wrong.slice(0, 3), "round", { n: adj, to: unit });
}

function mid(rng: Rng, l: Level, between: boolean): Ask {
  if (between) {
    const lo = ri(rng, 1, 8) / 10;
    const hi = lo + 0.1;
    const answer = Math.round((lo + 0.05) * 100) / 100;
    return { ...keypadAsk(rng, answer, "between", { lo, hi }, `${lo} < ? < ${hi}`, { dot: true, maxLen: 6 }), rule: { kind: "between", lo, hi } };
  }
  const unit = l.lv <= 2 ? 10 : l.lv === 3 ? byTier(l.tier, 100, 1000, 1000) : 100000;
  const a = ri(rng, 0, 8) * unit;
  const b = a + ri(rng, 1, 5) * 2 * unit;
  return keypadAsk(rng, (a + b) / 2, "midpoint", { a, b }, `${a} … ${b}`, { spread: unit, maxLen: 10 });
}

function kin(rng: Rng, kind: "sort" | "catch"): Ask {
  const pool = [
    { label: "0", c: "whole" }, { label: "7", c: "whole" }, { label: "12", c: "whole" }, { label: "25", c: "whole" },
    { label: "−3", c: "neg" }, { label: "−8", c: "neg" }, { label: "−12", c: "neg" }, { label: "−5", c: "neg" },
    { label: "1/2", c: "rat" }, { label: "0.75", c: "rat" }, { label: "−2.5", c: "rat" }, { label: "3.2", c: "rat" }, { label: "−1/4", c: "rat" }, { label: "5/3", c: "rat" },
  ];
  if (kind === "catch") {
    const items = shuffle(rng, pool).slice(0, 7);
    const good = items.filter((i) => i.c !== "rat");
    if (good.length === 0 || good.length === items.length) items[0] = pool.find((p) => p.c === (good.length === 0 ? "whole" : "rat"))!;
    const caught = items.filter((i) => i.c !== "rat").map((i) => i.label).sort();
    return {
      game: "catch",
      payload: { target: "§o.famIntAll", items: items.map((i) => ({ id: i.label, label: i.label })) },
      correctId: caught.join(","),
      options: opts([caught.join(","), items.map((i) => i.label).sort().join(","), "0"]),
      prompt: "kinCatch",
      vars: {},
      rule: { kind: "all", of: caught },
    };
  }
  const chosen = [
    pick(rng, pool.filter((p) => p.c === "whole")),
    pick(rng, pool.filter((p) => p.c === "neg")),
    ...shuffle(rng, pool.filter((p) => p.c === "rat")).slice(0, 2),
  ];
  const items = shuffle(rng, chosen);
  const bins = [{ id: "whole", label: "§o.famWhole", icon: "🔢" }, { id: "neg", label: "§o.famNeg", icon: "➖" }, { id: "rat", label: "§o.famRat", icon: "➗" }];
  const answer = items.map((i) => `${i.label}=${i.c}`).join(",");
  return {
    game: "sort",
    payload: { items: items.map((i) => ({ id: i.label, label: i.label })), bins },
    correctId: answer,
    options: opts([answer, items.map((i) => `${i.label}=whole`).join(","), items.map((i) => `${i.label}=rat`).join(",")]),
    prompt: "kinSort",
    vars: {},
  };
}

function ladder(rng: Rng): Ask {
  const names = ["thousand", "million", "billion"];
  const values = [1000, 1000000, 1000000000];
  const small = ri(rng, 0, 1);
  const big = ri(rng, small + 1, 2);
  const answer = values[big]! / values[small]!;
  const wrong = [...new Set([answer * 10, answer / 10, answer * 100, 100].filter((v) => v !== answer && v >= 10))].slice(0, 3);
  while (wrong.length < 3) wrong.push(answer * 1000 * (wrong.length + 1));
  return pickAsk(rng, answer, wrong, "ladder", { $big: `pn.${names[big]}`, $small: `pn.${names[small]}` });
}

function place(rng: Rng, l: Level, override?: number): Ask {
  const len = override ?? (l.lv <= 2 ? 3 : l.lv === 3 ? 4 : l.lv === 4 ? 6 : 7);
  const digits = shuffle(rng, ["1", "2", "3", "4", "5", "6", "7", "8", "9"]).slice(0, len);
  const idx = ri(rng, 0, len - 1);
  const d = Number(digits[idx]);
  const answer = d * 10 ** (len - 1 - idx);
  const n = digits.join("");
  // An override offers the digit's other place values, so no option outgrows the lesson's range.
  const near = override === undefined ? [d * 10 ** Math.min(len - 1, len - idx), d * 10 ** Math.max(0, len - 2 - idx), d, d * 10 ** (len - 1)] : [1, 10, 100, 1000].map((v) => d * v);
  const wrong = near.filter((v, i, a) => v !== answer && a.indexOf(v) === i).slice(0, 3);
  while (wrong.length < 3) wrong.push(d * 10 ** (len + wrong.length));
  return pickAsk(rng, answer, wrong, "place", { d, n });
}

function lakh(rng: Rng): Ask {
  const lakhs = ri(rng, 1, 99);
  const thousands = ri(rng, 0, 99);
  const n = lakhs * 100000 + thousands * 1000;
  const indian = `${lakhs},${String(thousands).padStart(2, "0")},000`;
  const wrong = [lakhs * 10000 + thousands * 1000, lakhs * 1000000 + thousands * 1000, n + 100000 * (lakhs < 90 ? 1 : -1)].filter((v) => v !== n);
  return pickAsk(rng, n, wrong.slice(0, 3), "lakh", {}, { kind: "text", text: indian });
}

function bond(rng: Rng, l: Level): Ask {
  const total = ri(rng, 3, byTier(l.tier, 5, 10, 10));
  const a = ri(rng, 1, total - 1);
  const answer = total - a;
  const wrong = wrongNumbers(rng, answer, [a, answer + 1, answer - 1], 3, 2, (x) => x >= 0 && x <= total);
  return pickAsk(rng, answer, wrong, "bond", { a, total }, { kind: "text", text: `${a} + ?  =  ${total}` });
}

function estimate(rng: Rng): Ask {
  let n = ri(rng, 12, 49);
  while ([4, 5, 6].includes(n % 10)) n = ri(rng, 12, 49);
  const emoji = pick(rng, THINGS);
  const answer = Math.round(n / 10) * 10;
  const wrong = [10, 20, 30, 40, 50].filter((v) => v !== answer && Math.abs(v - answer) >= 10).slice(0, 4);
  return pickAsk(rng, answer, shuffle(rng, wrong).slice(0, 3), "estimate", {}, { kind: "dots", count: n, emoji });
}

function story(rng: Rng, l: Level, op: "add" | "sub" | "both"): Ask {
  const kind = op === "both" ? pick(rng, ["add", "sub"] as const) : op;
  const max = byTier(l.tier, 5, 10, 20);
  const emoji = pick(rng, THINGS);
  if (kind === "add") {
    const a = ri(rng, 1, max - 1);
    const b = ri(rng, 1, max - a);
    const wrong = wrongNumbers(rng, a + b, [a + b + 1, a + b - 1, a, b], 3, 2, (x) => x >= 0);
    return pickAsk(rng, a + b, wrong, "storyAdd", { a, b }, { kind: "text", text: `${emoji.repeat(Math.min(a, 6))} ${a}   +   ${emoji.repeat(Math.min(b, 6))} ${b}` });
  }
  const total = ri(rng, 2, max);
  const gone = ri(rng, 1, total - 1);
  const wrong = wrongNumbers(rng, total - gone, [total, gone, total - gone + 1, total - gone - 1], 3, 2, (x) => x >= 0);
  return pickAsk(rng, total - gone, wrong, "storySub", { total, gone }, { kind: "dots", count: total, emoji });
}

function ordinal(rng: Rng, l: Level): Ask {
  const k = byTier(l.tier, 3, 4, 5);
  const row = shuffle(rng, FRIENDS).slice(0, k);
  const target = ri(rng, 1, k);
  return {
    game: "pick",
    payload: { options: row.map((e, i) => ({ id: String(i + 1), label: e })), layout: "tiles", lead: "🚩" },
    correctId: String(target),
    options: opts(row.map((_, i) => String(i + 1))),
    prompt: "ordinal",
    vars: { $ord: `ord.${target}` },
  };
}

/** Rolls one fresh Numeria question. */
export function rollNumeria(spec: NsSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "count": return count(rng, l, spec.frame === true);
    case "robotcount": return robotCount(rng, l);
    case "lasttag": return lastTag(rng, l);
    case "touchonce": return touchOnce(rng, l);
    case "dotsnap": return dotSnap(rng, l);
    case "fireflyflash": return fireflyFlash(rng, l);
    case "tenflash": return tenFlash(rng, l);
    case "stillsame": return stillSame(rng, l);
    case "emptybasket": return emptyBasket(rng, l);
    case "zerogate": return zeroGate(rng, l);
    case "numberhunt": return numberHunt(rng, l);
    case "nextdoor": return nextDoor(rng, l);
    case "onestone": return oneStone(rng, l);
    case "frogback": return frogBack(rng, l);
    case "rocket": return rocketCount(rng, l);
    case "cardline": return cardLine(rng, l);
    case "beatfish": return beatFish(rng, l);
    case "crownfix": return crownFix(rng, l);
    case "crocmouth": return crocMouth(rng, l);
    case "splitstick": return splitStick(rng, l);
    case "turtleraft": return turtleRaft(rng, l);
    case "twohands": return twoHands(rng, l);
    case "paintboats": return paintBoats(rng, l);
    case "ducksigns": return duckSigns(rng, l);
    case "racejudge": return raceJudge(rng, l);
    case "signfix": return signFix(rng, l);
    case "trackfix": return trackFix(rng, l);
    case "cardgap": return cardGap(rng, l);
    case "leafducks": return leafDucks(rng, l);
    case "marblebag": return marbleBag(rng, l);
    case "bubbletrail": return bubbleTrail(rng, l);
    case "numbertag": return numberTag(rng, l);
    case "creektwins": return creekTwins(rng, l);
    case "numtrace": return numeralSteps(rng, l);
    case "teenwrite": return teenWrite(rng, l);
    case "hopchant": return hopChant(rng, l);
    case "tensstairs": return tensStairs(rng, l);
    case "pairup": return pairUp(rng, l);
    case "makefair": return makeFair(rng, l);
    case "morechute": return moreChute(rng, l);
    case "picnic": return picnic(rng, l);
    case "cottagesort": return cottageSort(rng, l);
    case "trickyrows": return trickyRows(rng, l);
    case "fruitbasket": return fruitBasket(rng, l);
    case "give": return give(rng, l);
    case "feed": return feed(rng, l);
    case "boat": return leaveboat(rng, l);
    case "more": return more(rng, l, spec.ask ?? "bigger", spec.equal === true, spec.dots === true);
    case "show": return show(rng, l, spec.zero === true);
    case "twin": return twin(rng, l, spec.kind);
    case "next": return next(rng, l, spec.steps, spec.dir ?? "up", spec.mid === true, spec.type === true, spec.through0 === true);
    case "neighbour": return neighbour(rng, l, spec.deltas);
    case "order": return order(rng, l, spec.kind, spec.dir ?? "asc", spec.max);
    case "sign": return sign(rng, l);
    case "line": return line(rng, l, spec.neg === true, spec.rational === true);
    case "readLine": return readLine(rng, l, spec.rational === true);
    case "words": return words(rng, l, spec.dir);
    case "roman": return roman(rng, l, spec.max, spec.dir, spec.clock);
    case "oddEven": return oddEven(rng, l);
    case "signed": return signedAsk(rng, l, spec.kind, spec.ui ?? "keypad");
    case "round": return roundAsk(rng, l, spec.to);
    case "mid": return mid(rng, l, spec.between === true);
    case "kin": return kin(rng, spec.kind);
    case "ladder": return ladder(rng);
    case "place": return place(rng, l, spec.digits);
    case "lakh": return lakh(rng);
    case "bond": return bond(rng, l);
    case "estimate": return estimate(rng);
    case "story": return story(rng, l, spec.op);
    case "ordinal": return ordinal(rng, l);
  }
}

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollNumeria);
