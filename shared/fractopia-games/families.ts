import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { GameKind } from "../scenes/fractopia/games/types.js";
import { ARITH, arithOptions, denPool, type ArithKind } from "./arith.js";
import { buildPart } from "./buildPart.js";
import { cakeCheck } from "./cakeCheck.js";
import { coinSwap } from "./coinSwap.js";
import { stoneNames } from "./stoneNames.js";
import { cutterPick } from "./cutterPick.js";
import { doorPaint } from "./doorPaint.js";
import { flipPair } from "./flipPair.js";
import { foldFlat } from "./foldFlat.js";
import { halfBaskets } from "./halfBaskets.js";
import { lineCutter } from "./lineCutter.js";
import { missingPlate } from "./missingPlate.js";
import { pairOff } from "./pairOff.js";
import { ringGroups } from "./ringGroups.js";
import { pizzaBox } from "./pizzaBox.js";
import { quarterFold } from "./quarterFold.js";
import { shareSort } from "./shareSort.js";
import { signWrite } from "./signWrite.js";
import { sliceFix } from "./sliceFix.js";
import { stripStack } from "./stripStack.js";
import { toyDeal } from "./toyDeal.js";
import { trackLabels } from "./trackLabels.js";
import { wobblyCut } from "./wobblyCut.js";
import { add, cmp, gcd, mixedText, mul, rat, sub, text, type Rat } from "./rational.js";

export interface Opt {
  id: string;
  /** Literal label (a fraction, a number). */
  label?: string;
  /** Strings key of a translated label. */
  key?: string;
}

/** What a family rolls: the game's numbers, the right answer and the words around them. */
export interface Ask {
  game: GameKind;
  /** The game's own fields (everything in the scene except type, skin and ui). */
  payload: Record<string, unknown>;
  correctId: string;
  options: Opt[];
  /** Prompt template key; `$name` variables are strings keys translated at present time. */
  prompt: string;
  vars: Record<string, string | number>;
  /** Typed-in answers are equal-by-value (and, when `simplest`, in lowest terms). */
  rational?: { simplest: boolean };
  /** Wrong answer id -> misconception tag, for games with reasons. */
  misconception?: Record<string, string>;
}

export type ConceptKind = "fracToDec" | "fracToPct" | "recurring" | "repeatingEquals" | "oddFace" | "productSize" | "signedSub" | "signedMul" | "signedWalk" | "decToFrac";

export type GameSpec =
  | { family: "fairCut" }
  | { family: "lineCutter" }
  | { family: "wobblyCut" }
  | { family: "shareSort" }
  | { family: "cutterPick" }
  | { family: "flipPair" }
  | { family: "signWrite" }
  | { family: "sliceFix" }
  | { family: "doorPaint" }
  | { family: "stripStack" }
  | { family: "coinSwap" }
  | { family: "stoneNames" }
  | { family: "trackLabels" }
  | { family: "pairOff" }
  | { family: "ringGroups" }
  | { family: "buildPart" }
  | { family: "cakeCheck" }
  | { family: "foldFlat" }
  | { family: "quarterFold" }
  | { family: "pizzaBox" }
  | { family: "toyDeal" }
  | { family: "missingPlate" }
  | { family: "shade"; unit?: boolean }
  | { family: "halfOrNot" }
  | { family: "halfBaskets" }
  | { family: "nameIt"; unit?: boolean; shape?: "pizza" | "bar"; tenths?: boolean }
  | { family: "hopTo"; max?: number; den?: number[] }
  | { family: "count"; den: number; past?: boolean }
  | { family: "readLine"; max?: number }
  | { family: "compare"; kind: "sameDen" | "sameNum" | "diffDen" | "any"; equal?: boolean; ask?: "bigger" | "smaller" | "either" }
  | { family: "catch"; kind: "eq" | "lowest" | "half" | "whole" | "ends"; target?: Rat }
  | { family: "ofSet"; unit?: boolean; share?: boolean }
  | { family: "order"; kind: "sameDen" | "sameNum" | "unlike" | "mixed" }
  | { family: "bricks"; kind: "eq" | "add" | "sub" | "build" }
  | { family: "oven"; arith: ArithKind }
  | { family: "balloons"; arith: ArithKind }
  | { family: "concept"; kind: ConceptKind };

const pick = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;
const frac = (r: { n: number; d: number }): string => `${r.n}/${r.d}`;
const shapeOf = (rng: Rng): "pizza" | "bar" => (rng() < 0.55 ? "pizza" : "bar");
const food = (shape: "pizza" | "bar"): string => (shape === "pizza" ? "food.pizza" : "food.bar");

/** Distinct raw (unreduced) neighbours of `n/d`, none equal in value to it. */
function rawNeighbours(rng: Rng, n: number, d: number, count = 3): string[] {
  const cand: [number, number][] = [[n + 1, d], [n - 1, d], [n, d + 1], [n, d - 1], [d, n], [n + 2, d], [n + 1, d + 1], [n - 1, d - 1]];
  const out: string[] = [];
  for (const [a, b] of shuffle(rng, cand)) {
    if (a < 1 || b < 2 || (n < d && a >= b)) continue;
    if (a * d === n * b || out.includes(`${a}/${b}`)) continue;
    out.push(`${a}/${b}`);
    if (out.length === count) break;
  }
  for (let k = 2; out.length < count; k++) if (!out.includes(`${n}/${d + k}`)) out.push(`${n}/${d + k}`);
  return out;
}

function fairCut(rng: Rng, tier: number, lv: number): Ask {
  const parts = randInt(rng, 2, Math.min(3 + tier, lv === 0 ? 4 : 8));
  const fair = rng() < 0.5;
  const shape = shapeOf(rng);
  let cuts: number[] | undefined;
  if (!fair) {
    for (let tries = 0; tries < 60 && cuts === undefined; tries++) {
      const raw = Array.from({ length: parts - 1 }, () => 0.06 + rng() * 0.88).sort((a, b) => a - b);
      const gapsOk = [0, ...raw, 1].every((v, i, arr) => i === 0 || v - arr[i - 1]! >= 0.07);
      const off = raw.some((v, i) => Math.abs(v - (i + 1) / parts) > 0.07);
      if (gapsOk && off) cuts = raw.map((v) => Math.round(v * 1000) / 1000);
    }
    cuts ??= Array.from({ length: parts - 1 }, (_, i) => (i === 0 ? 1.45 : i + 1) / parts).map((v) => Math.round(v * 1000) / 1000);
  }
  return {
    game: "fair-inspector",
    payload: { shape, parts, ...(cuts && { cuts }) },
    correctId: fair ? "fair" : "unfair",
    options: [{ id: "fair", key: "o.fair" }, { id: "unfair", key: "o.unfair" }],
    prompt: "fair",
    vars: { $food: food(shape) },
  };
}

function shade(rng: Rng, tier: number, lv: number, unit: boolean): Ask {
  const d = pick(rng, denPool(lv, tier));
  const n = unit || d === 2 ? 1 : randInt(rng, 1, d - 1);
  const shape = shapeOf(rng);
  const counts = [...new Set([n, n + 1, n - 1, d - n].filter((k) => k >= 1 && k < d))];
  while (counts.length < Math.min(4, d - 1)) {
    const k = randInt(rng, 1, d - 1);
    if (!counts.includes(k)) counts.push(k);
  }
  return {
    game: "pizza-chef",
    payload: { d, n, shape },
    correctId: String(n),
    options: counts.slice(0, 4).map((k) => ({ id: String(k), label: String(k) })),
    prompt: "shade",
    vars: { n, d, $food: food(shape) },
  };
}

function halfOrNot(rng: Rng, tier: number): Ask {
  const parts = pick(rng, tier === 1 ? [2, 4] : [2, 4, 6, 8]);
  const half = rng() < 0.5;
  const shaded = half ? parts / 2 : pick(rng, Array.from({ length: parts - 1 }, (_, i) => i + 1).filter((s) => s * 2 !== parts));
  const kind = rng() < 0.5 ? "pizza" : "bar";
  return {
    game: "balloon-pop",
    payload: { options: shuffle(rng, [{ id: "yes", label: "yes" }, { id: "no", label: "no" }]), picture: { kind, parts, shaded } },
    correctId: half ? "yes" : "no",
    options: [{ id: "yes", key: "o.yes" }, { id: "no", key: "o.no" }],
    prompt: "half",
    vars: { $food: food(kind) },
  };
}

function nameIt(rng: Rng, tier: number, lv: number, unit: boolean, shape: "pizza" | "bar" | undefined, tenths: boolean): Ask {
  const parts = tenths ? 10 : pick(rng, denPool(lv, tier));
  const shaded = unit ? 1 : randInt(rng, 1, parts - 1);
  const kind = shape ?? shapeOf(rng);
  const wrong = rawNeighbours(rng, shaded, parts);
  const labels = shuffle(rng, [frac({ n: shaded, d: parts }), ...wrong]);
  return {
    game: "balloon-pop",
    payload: { options: labels.map((l) => ({ id: l, label: l })), picture: { kind, parts, shaded } },
    correctId: frac({ n: shaded, d: parts }),
    options: labels.map((l) => ({ id: l, label: l })),
    prompt: unit ? "nameUnit" : "name",
    vars: { d: parts, $food: food(kind) },
  };
}

const tick = (t: number, den: number): string => {
  if (t % den === 0) return String(t / den);
  const w = Math.floor(t / den);
  return w === 0 ? `${t % den}/${den}` : `${w} ${t % den}/${den}`;
};
const improper = (t: number, den: number): string => (t % den === 0 ? String(t / den) : `${t}/${den}`);

function hopTo(rng: Rng, tier: number, lv: number, spec: { max?: number; den?: number[] }): Ask {
  const den = pick(rng, spec.den ?? denPool(lv, tier));
  const max = spec.max ?? (lv >= 3 && tier >= 2 ? 2 : 1);
  const total = den * max;
  const target = randInt(rng, 1, total);
  const ask = improper(target, den);
  return {
    game: "frog-hop",
    payload: { mode: "hop", den, max, ask, labels: tier === 1 ? "all" : "wholes" },
    correctId: String(target),
    options: [...new Set([target, Math.max(0, target - 1), Math.min(total, target + 1), Math.max(0, target - 2)])].map((t) => ({ id: String(t), label: improper(t, den) })),
    prompt: "hop",
    vars: { f: ask },
  };
}

function count(rng: Rng, den: number, past: boolean): Ask {
  const maxStart = past ? den * 2 : den;
  const next = randInt(rng, 3, maxStart + 1);
  const seq = [next - 3, next - 2, next - 1].map((t) => tick(t, den)).join(", ");
  const max = Math.max(1, Math.ceil(next / den));
  const total = max * den;
  return {
    game: "frog-hop",
    payload: { mode: "hop", den: Math.min(den, 10), max, ask: tick(next, den), labels: "all" },
    correctId: String(next),
    options: [...new Set([next, next - 1, next + 1, next - 2])].filter((t) => t >= 0 && t <= total).map((t) => ({ id: String(t), label: tick(t, den) })),
    prompt: "count",
    vars: { seq, unit: den === 2 ? 1 : den === 4 ? 2 : den === 10 ? 3 : 4 },
  };
}

function readLine(rng: Rng, tier: number, lv: number, maxSpec: number | undefined): Ask {
  const den = pick(rng, denPool(lv, tier).filter((d) => d <= 8));
  const max = maxSpec ?? 1;
  const total = den * max;
  const marker = randInt(rng, 1, total - 1);
  const labelOf = (t: number): string => improper(t, den);
  const others = shuffle(rng, Array.from({ length: total + 1 }, (_, t) => t).filter((t) => t !== marker && t > 0)).slice(0, 3);
  const ids = shuffle(rng, [marker, ...others]).map(labelOf);
  return {
    game: "frog-hop",
    payload: { mode: "read", den, max, marker, labels: tier === 1 ? "all" : "none", choices: ids.map((l) => ({ id: l, label: l })) },
    correctId: labelOf(marker),
    options: ids.map((l) => ({ id: l, label: l })),
    prompt: "readLine",
    vars: {},
  };
}

function compare(rng: Rng, tier: number, lv: number, spec: { kind: string; equal?: boolean; ask?: string }): Ask {
  let a: Rat = { n: 1, d: 2 };
  let b: Rat = { n: 1, d: 3 };
  const wantEqual = spec.equal === true && rng() < 0.3;
  for (let i = 0; i < 80; i++) {
    const d1 = pick(rng, denPool(lv, tier));
    const d2 = pick(rng, denPool(lv, tier));
    if (spec.kind === "sameDen") {
      const d = Math.max(3, d1);
      a = { n: randInt(rng, 1, d - 1), d };
      b = { n: randInt(rng, 1, d - 1), d };
    } else if (spec.kind === "sameNum") {
      const n = randInt(rng, 1, 4);
      a = { n, d: Math.max(n + 1, d1) };
      b = { n, d: Math.max(n + 1, d2) };
    } else {
      a = { n: randInt(rng, 1, d1 - 1), d: d1 };
      b = { n: randInt(rng, 1, d2 - 1), d: d2 };
    }
    if (wantEqual) {
      const k = pick(rng, [2, 3]);
      a = { n: randInt(rng, 1, 3), d: pick(rng, [2, 3, 4, 5]) };
      a = { n: Math.min(a.n, a.d - 1), d: a.d };
      b = { n: a.n * k, d: a.d * k };
      break;
    }
    if (cmp(a, b) !== 0) break;
  }
  const askWord = spec.ask === "either" ? (rng() < 0.5 ? "bigger" : "smaller") : (spec.ask ?? "bigger");
  const c = cmp(a, b);
  const correct = c === 0 ? "eq" : (askWord === "bigger") === c > 0 ? "a" : "b";
  const allowEqual = spec.equal === true;
  return {
    game: "cake-duel",
    payload: { a, b, ask: askWord, allowEqual },
    correctId: correct,
    options: [{ id: "a", label: frac(a) }, { id: "b", label: frac(b) }, ...(allowEqual ? [{ id: "eq", key: "o.same" }] : [])],
    prompt: allowEqual ? `cmpEq.${askWord}` : `cmp.${askWord}`,
    vars: { a: frac(a), b: frac(b) },
  };
}

function ends(a: Rat): boolean {
  let d = rat(a.n, a.d).d;
  for (const p of [2, 5]) while (d % p === 0) d /= p;
  return d === 1;
}

function catchAsk(rng: Rng, tier: number, lv: number, kind: string, fixed: Rat | undefined): Ask {
  const items: { label: string; good: boolean }[] = [];
  let target = "";
  let prompt = "catchEq";
  const seen = new Set<string>();
  const push = (n: number, d: number, good: boolean) => {
    const k = `${n}/${d}`;
    if (seen.has(k) || n < 1 || d < 2 || items.length >= 6) return;
    seen.add(k);
    items.push({ label: k, good });
  };
  if (kind === "eq") {
    const base = fixed ?? rat(...pick(rng, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5]] as [number, number][]));
    target = frac(base);
    const goods = tier === 1 ? 2 : 3;
    const ks = shuffle(rng, [2, 3, 4, 5, 6]).slice(0, goods);
    for (const k of ks) push(base.n * k, base.d * k, true);
    for (let tries = 0; items.length < 6 && tries < 60; tries++) {
      const k = pick(rng, [2, 3, 4, 5]);
      const delta = pick(rng, [-1, 1, 2]);
      const n = base.n * k + delta;
      if (n >= 1 && n * base.d !== base.n * (base.d * k)) push(n, base.d * k, false);
    }
  } else if (kind === "lowest") {
    prompt = "catchLowest";
    for (let tries = 0; items.length < 6 && tries < 200; tries++) {
      const d = pick(rng, denPool(Math.max(lv, 3), tier));
      const n = randInt(rng, 1, d - 1);
      const good = gcd(n, d) === 1;
      const goods = items.filter((i) => i.good).length;
      if (good ? goods < 3 : items.length - goods < 3) push(n, d, good);
    }
  } else if (kind === "half") {
    prompt = "catchHalf";
    for (let tries = 0; items.length < 6 && tries < 200; tries++) {
      const d = pick(rng, denPool(lv, tier).filter((x) => x >= 4));
      const n = randInt(rng, 1, d - 1);
      const good = n * 2 >= d;
      const goods = items.filter((i) => i.good).length;
      if (good ? goods < 3 : items.length - goods < 3) push(n, d, good);
    }
  } else if (kind === "whole") {
    prompt = "catchWhole";
    for (let tries = 0; items.length < 6 && tries < 200; tries++) {
      const d = pick(rng, denPool(lv, tier).filter((x) => x >= 2));
      const good = rng() < 0.5;
      const n = good ? d : randInt(rng, 1, d - 1);
      const goods = items.filter((i) => i.good).length;
      if (good ? goods < 3 : items.length - goods < 3) push(n, d, good);
    }
  } else {
    prompt = "catchEnds";
    for (let tries = 0; items.length < 6 && tries < 300; tries++) {
      const d = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20]);
      const n = randInt(rng, 1, d - 1);
      const good = ends({ n, d });
      const goods = items.filter((i) => i.good).length;
      if (good ? goods < 3 : items.length - goods < 3) push(n, d, good);
    }
  }
  if (!items.some((i) => i.good)) items[0] = { ...items[0]!, good: true };
  const shuffled = shuffle(rng, items).map((it, i) => ({ id: `i${i}`, label: it.label, good: it.good }));
  const goodIds = shuffled.filter((i) => i.good).map((i) => i.id).sort();
  const correct = goodIds.join(",");
  const wrongSets = shuffle(rng, [
    shuffled.filter((i) => !i.good).map((i) => i.id).sort().join(","),
    goodIds.slice(1).join(",") || shuffled[0]!.id,
    [...goodIds, shuffled.find((i) => !i.good)?.id ?? "i9"].sort().join(","),
    goodIds.length > 1 ? goodIds.slice(0, 1).join(",") : shuffled.find((i) => !i.good)!.id,
  ]).filter((s) => s !== correct && s !== "");
  const label = (ids: string): string => ids.split(",").map((id) => shuffled.find((i) => i.id === id)?.label ?? id).join(", ");
  const optionIds = [...new Set([correct, ...wrongSets])].slice(0, 4);
  return {
    game: "treat-catch",
    payload: { target: target || "", items: shuffled.map((i) => ({ id: i.id, label: i.label })) },
    correctId: correct,
    options: optionIds.map((id) => ({ id, label: label(id) })),
    prompt,
    vars: { f: target },
  };
}

function ofSet(rng: Rng, tier: number, lv: number, unit: boolean, share: boolean): Ask {
  const dPool = lv === 0 ? [2] : lv === 1 ? [2, 4] : lv === 2 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 8, 10];
  const d = share ? pick(rng, lv === 0 ? [2, 3, 4] : [2, 3, 4, 5]) : pick(rng, dPool);
  const n = share || unit || d === 2 ? 1 : randInt(rng, 1, d - 1);
  const cap = lv >= 4 ? 10 : lv >= 3 ? 8 : 5;
  const each = randInt(rng, 1, Math.max(2, Math.min(cap, Math.floor((tier === 1 ? 24 : 40) / d))));
  const total = d * each;
  const ans = n * each;
  const near = [...new Set([ans, ans + each, Math.max(1, ans - each), ans + 1, total - ans || ans + 2])].filter((x) => x > 0);
  return {
    game: "share-crew",
    payload: { total, groups: d, take: n },
    correctId: String(ans),
    options: shuffle(rng, near.slice(0, 4)).map((x) => ({ id: String(x), label: String(x) })),
    prompt: share ? "shareEach" : "ofSet",
    vars: { n, d, total },
  };
}

function order(rng: Rng, tier: number, lv: number, kind: string): Ask {
  const size = tier === 1 ? 3 : tier === 2 ? 4 : 5;
  const vals: { label: string; value: number }[] = [];
  const addVal = (n: number, d: number, label?: string) => {
    const v = n / d;
    if (vals.some((x) => Math.abs(x.value - v) < 1e-9)) return;
    vals.push({ label: label ?? `${n}/${d}`, value: v });
  };
  for (let tries = 0; vals.length < size && tries < 300; tries++) {
    if (kind === "sameDen") {
      const d = Math.max(size + 1, pick(rng, [5, 6, 8, 10, 12]));
      addVal(randInt(rng, 1, d - 1), d);
    } else if (kind === "sameNum") {
      const n = randInt(rng, 1, 3);
      addVal(n, randInt(rng, n + 1, 12));
    } else if (kind === "mixed") {
      const d = pick(rng, [2, 3, 4, 5]);
      const w = randInt(rng, 0, 3);
      const n = randInt(rng, 1, d - 1);
      addVal(w * d + n, d, w === 0 ? `${n}/${d}` : `${w} ${n}/${d}`);
    } else {
      const d = pick(rng, denPool(Math.max(lv, 3), tier));
      addVal(randInt(rng, 1, d - 1), d);
    }
  }
  const desc = tier === 3 && rng() < 0.4;
  const items = shuffle(rng, vals).map((v, i) => ({ id: `c${i}`, label: v.label, value: v.value }));
  const sorted = [...items].sort((a, b) => (desc ? b.value - a.value : a.value - b.value)).map((i) => i.id);
  const correct = sorted.join(",");
  const alt = new Set<string>([correct]);
  for (let tries = 0; alt.size < 4 && tries < 30; tries++) alt.add(shuffle(rng, sorted).join(","));
  return {
    game: "order-train",
    payload: { items, dir: desc ? "desc" : "asc" },
    correctId: correct,
    options: [...alt].map((ids) => ({ id: ids, label: ids.split(",").map((id) => items.find((i) => i.id === id)!.label).join(", ") })),
    prompt: desc ? "orderDesc" : "orderAsc",
    vars: {},
  };
}

function bricks(rng: Rng, tier: number, lv: number, kind: string): Ask {
  if (kind === "eq") {
    const base = pick(rng, [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [2, 5], [3, 5], [5, 6]].slice(0, tier === 1 ? 4 : 8) as [number, number][]);
    const k = randInt(rng, 2, Math.max(2, Math.min(4, Math.floor(12 / base[1]))));
    const u = base[1] * k;
    const ans = base[0] * k;
    return bricksAsk(rng, { n: base[0], d: base[1] }, u, "bar", ans, "bricksEq", { n: base[0], d: base[1], u });
  }
  if (kind === "build") {
    const d = pick(rng, denPool(Math.min(lv, 3), tier).filter((x) => x >= 3));
    const n = randInt(rng, 2, d - 1);
    return bricksAsk(rng, { n, d }, d, "label", n, "bricksBuild", { n, d });
  }
  const d = pick(rng, denPool(lv, tier).filter((x) => x >= 4));
  if (kind === "add") {
    const a = randInt(rng, 1, d - 2);
    const b = randInt(rng, 1, d - 1 - a);
    return bricksAsk(rng, { n: a + b, d }, d, "none", a + b, "bricksAdd", { a, b, d });
  }
  const a = randInt(rng, 2, d - 1);
  const b = randInt(rng, 1, a - 1);
  return bricksAsk(rng, { n: a - b, d }, d, "none", a - b, "bricksSub", { a, b, d });
}

function bricksAsk(rng: Rng, target: Rat, unitD: number, show: "bar" | "label" | "none", ans: number, prompt: string, vars: Record<string, number>): Ask {
  const cap = Math.max(unitD, Math.ceil((target.n / target.d) * unitD) + 2);
  const near = [...new Set([ans, ans + 1, Math.max(1, ans - 1), ans + 2])].filter((x) => x >= 1);
  return {
    game: "brick-builder",
    payload: { unitD, target, show, cap: Math.min(cap, 24) },
    correctId: String(ans),
    options: shuffle(rng, near).map((x) => ({ id: String(x), label: String(x) })),
    prompt,
    vars,
  };
}

function withArith(rng: Rng, lv: number, tier: number, kind: ArithKind, via: "oven" | "balloons"): Ask {
  const a = ARITH[kind](rng, lv, tier);
  const { correct, all } = arithOptions(rng, a);
  const vars = { expr: a.expr };
  if (via === "balloons") {
    return {
      game: "balloon-pop",
      payload: { options: all.map((l) => ({ id: l, label: l })) },
      correctId: correct,
      options: all.map((l) => ({ id: l, label: l })),
      prompt: a.prompt,
      vars,
      rational: { simplest: a.simplest },
    };
  }
  const maxN = a.mode === "whole" ? a.answer.n + 12 : Math.min(60, Math.max(a.answer.n, Math.floor(a.answer.n / a.answer.d)) + 8);
  return {
    game: "oven-machine",
    payload: { expr: a.expr, mode: a.mode, maxN: Math.max(9, maxN), maxD: Math.min(20, Math.max(12, a.answer.d + 4)) },
    correctId: correct,
    options: all.map((l) => ({ id: l, label: l })),
    prompt: a.prompt,
    vars,
    rational: { simplest: a.simplest },
  };
}

function balloonsOf(rng: Rng, correct: string, wrong: string[], prompt: string, vars: Record<string, string | number>): Ask {
  const all = shuffle(rng, [correct, ...wrong.filter((w) => w !== correct)].slice(0, 4));
  return {
    game: "balloon-pop",
    payload: { options: all.map((l) => ({ id: l, label: l })) },
    correctId: correct,
    options: all.map((l) => ({ id: l, label: l })),
    prompt,
    vars,
  };
}

const DECIMALS: [number, number][] = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 8], [3, 8], [1, 10], [7, 10], [9, 10], [1, 20], [3, 20]];
const dec = (n: number, d: number): string => String(Math.round((n / d) * 1000) / 1000);

function concept(rng: Rng, tier: number, kind: ConceptKind): Ask {
  switch (kind) {
    case "fracToDec": {
      const [n, d] = pick(rng, DECIMALS);
      const right = dec(n, d);
      const wrong = [dec(d, n * 10), String(Math.round((1 / d) * 100) / 100 || 0.5), dec(n, d * 10), dec(d - n, d)].filter((w) => w !== right);
      return balloonsOf(rng, right, [...new Set([...wrong, "0.7", "0.35"])], "toDec", { f: `${n}/${d}` });
    }
    case "fracToPct": {
      const [n, d] = pick(rng, DECIMALS);
      const right = `${Math.round((n / d) * 1000) / 10}%`;
      const wrong = [`${Math.round((d / n) * 10) / 10}%`, `${Math.round((n / d) * 10) / 10}%`, `${Math.round((1 - n / d) * 1000) / 10}%`, "5%", "40%"].filter((w) => w !== right);
      return balloonsOf(rng, right, [...new Set(wrong)], "toPct", { f: `${n}/${d}` });
    }
    case "decToFrac": {
      const [n, d] = pick(rng, DECIMALS);
      const r = rat(n, d);
      const right = text(r);
      return balloonsOf(rng, right, [text(rat(r.d, r.n)), text(rat(r.n + 1, r.d)), text(rat(r.n, r.d + 2)), "1/3"].filter((w) => w !== right), "decToFrac", { f: dec(n, d) });
    }
    case "recurring": {
      const pool: [string, string][] = [["1/3", "0.333…"], ["2/3", "0.666…"], ["1/6", "0.1666…"], ["1/9", "0.111…"], ["5/6", "0.8333…"], ["2/9", "0.222…"], ["1/7", "0.142857…"]];
      const [f, right] = pick(rng, pool);
      const wrong = pool.map((p) => p[1]).filter((w) => w !== right);
      return balloonsOf(rng, right, shuffle(rng, wrong).slice(0, 3), "toDec", { f });
    }
    case "repeatingEquals": {
      const pool: [string, string][] = [["0.999…", "1"], ["0.333…", "1/3"], ["0.666…", "2/3"], ["0.222…", "2/9"]];
      const [d, right] = pick(rng, pool);
      return balloonsOf(rng, right, ["0.9", "9/10", "99/100", "1/2", "1/3", "2/3", "1/9"].filter((w) => w !== right).slice(0, 3 + (tier > 0 ? 0 : 0)), "equalsOf", { f: d });
    }
    case "oddFace": {
      const [n, d] = pick(rng, DECIMALS.filter(([a, b]) => b !== 20 && a / b !== 0.5));
      const faces = [`${n * 2}/${d * 2}`, dec(n, d), `${Math.round((n / d) * 1000) / 10}%`, `${n * 3}/${d * 3}`];
      const odd = pick(rng, [`${n}/${d + 1}`, dec(n, d * 2), `${Math.round((n / d) * 1000) / 10 + 10}%`]);
      return balloonsOf(rng, odd, shuffle(rng, faces).slice(0, 3), "oddFace", { f: `${n}/${d}` });
    }
    case "productSize": {
      const k = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
      const smaller = rng() < 0.5;
      const f = smaller ? rat(randInt(rng, 1, 3), pick(rng, [4, 5, 6])) : rat(pick(rng, [3, 5, 7]), pick(rng, [2, 3, 4]));
      const fs = text(f);
      const right = f.n < f.d ? "smaller" : "bigger";
      return {
        game: "balloon-pop",
        payload: { options: shuffle(rng, ["smaller", "bigger", "same"]).map((id) => ({ id, label: id })) },
        correctId: right,
        options: [{ id: "smaller", key: "o.smaller" }, { id: "bigger", key: "o.bigger" }, { id: "same", key: "o.sameSize" }],
        prompt: "productSize",
        vars: { f: fs, k },
      };
    }
    case "signedSub": {
      const [p, q] = pick(rng, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 6]] as [number, number][]);
      const a = rat(randInt(rng, 1, p - 1), p);
      const b = rat(randInt(rng, 1, q - 1), q);
      const r = sub(a, b);
      const right = text(r);
      const wrong = [text(sub(b, a)), text(add(a, b)), text(rat(a.n - b.n, a.d - b.d === 0 ? 1 : a.d - b.d)), text(rat(r.n + 1, r.d))].filter((w) => w !== right);
      return balloonsOf(rng, right, [...new Set(wrong)], "evalSimplest", { expr: `${text(a)} − ${text(b)}` });
    }
    case "signedMul": {
      const a = rat(-randInt(rng, 1, 3), pick(rng, [2, 3, 4]));
      const b = rat(randInt(rng, 1, 3), pick(rng, [2, 3, 5]));
      const r = mul(a, b);
      const right = text(r);
      const wrong = [text({ n: -r.n, d: r.d }), text(add(a, b)), text(rat(r.n + 1, r.d)), text(rat(r.n, r.d + 1))].filter((w) => w !== right);
      return balloonsOf(rng, right, [...new Set(wrong)], "evalSimplest", { expr: `${text(a)} × ${text(b)}` });
    }
    default: {
      // signedWalk: start, then hops of ±1/d
      const d = pick(rng, [2, 3, 4]);
      const start = randInt(rng, -2, 2);
      const hops = Array.from({ length: 3 }, () => (rng() < 0.5 ? -1 : 1) * randInt(rng, 1, d));
      const end = rat(start * d + hops.reduce((s, h) => s + h, 0), d);
      const right = text(end);
      const wrong = [text(rat(end.n + 1, end.d)), text(rat(end.n - 1, end.d)), text(rat(-end.n, end.d))].filter((w) => w !== right);
      const trip = hops.map((h) => `${h < 0 ? "−" : "+"} ${Math.abs(h)}/${d}`).join(" ");
      return balloonsOf(rng, right, [...new Set(wrong), "0"], "evalSimplest", { expr: `${start} ${trip}` });
    }
  }
}

/** Rolls one fresh question for a game spec. */
export function roll(spec: GameSpec, rng: Rng, tier: number, lv: number): Ask {
  switch (spec.family) {
    case "fairCut":
      return fairCut(rng, tier, lv);
    case "lineCutter":
      return lineCutter(rng, tier);
    case "shareSort":
      return shareSort(rng, tier);
    case "wobblyCut":
      return wobblyCut(rng, tier);
    case "cutterPick":
      return cutterPick(rng, tier);
    case "flipPair":
      return flipPair(rng, tier);
    case "signWrite":
      return signWrite(rng, tier);
    case "sliceFix":
      return sliceFix(rng, tier);
    case "doorPaint":
      return doorPaint(rng, tier);
    case "stripStack":
      return stripStack(rng, tier);
    case "coinSwap":
      return coinSwap(rng, tier);
    case "stoneNames":
      return stoneNames(rng, tier);
    case "trackLabels":
      return trackLabels(rng, tier);
    case "pairOff":
      return pairOff(rng, tier);
    case "ringGroups":
      return ringGroups(rng, tier);
    case "buildPart":
      return buildPart(rng, tier);
    case "cakeCheck":
      return cakeCheck(rng, tier);
    case "foldFlat":
      return foldFlat(rng, tier);
    case "quarterFold":
      return quarterFold(rng, tier);
    case "pizzaBox":
      return pizzaBox(rng, tier);
    case "toyDeal":
      return toyDeal(rng, tier);
    case "missingPlate":
      return missingPlate(rng, tier);
    case "shade":
      return shade(rng, tier, lv, spec.unit === true);
    case "halfOrNot":
      return halfOrNot(rng, tier);
    case "halfBaskets":
      return halfBaskets(rng, tier);
    case "nameIt":
      return nameIt(rng, tier, lv, spec.unit === true, spec.shape, spec.tenths === true);
    case "hopTo":
      return hopTo(rng, tier, lv, spec);
    case "count":
      return count(rng, spec.den, spec.past === true);
    case "readLine":
      return readLine(rng, tier, lv, spec.max);
    case "compare":
      return compare(rng, tier, lv, spec);
    case "catch":
      return catchAsk(rng, tier, lv, spec.kind, spec.target);
    case "ofSet":
      return ofSet(rng, tier, lv, spec.unit === true, spec.share === true);
    case "order":
      return order(rng, tier, lv, spec.kind);
    case "bricks":
      return bricks(rng, tier, lv, spec.kind);
    case "oven":
      return withArith(rng, lv, tier, spec.arith, "oven");
    case "balloons":
      return withArith(rng, lv, tier, spec.arith, "balloons");
    case "concept":
      return concept(rng, tier, spec.kind);
  }
}

export { mixedText };
