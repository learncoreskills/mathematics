import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { blockParade } from "./blockparade.js";
import { orderFill } from "./orderfill.js";
import { carrollCabin } from "./carrollcabin.js";
import { critterRow } from "./critters.js";
import { fibFinder } from "./fibfinder.js";
import { rowsEven } from "./rowseven.js";
import { gate } from "./gate.js";
import { graphgarden } from "./graphgarden.js";
import { hoopLasso } from "./hooplasso.js";
import { laundry } from "./laundry.js";
import { mysteryHoops } from "./mysteryhoops.js";
import { ownRule } from "./ownrule.js";
import { pens } from "./pens.js";
import { signs } from "./signs.js";
import { shoepairs } from "./shoepairs.js";
import { tidycart } from "./tidycart.js";
import { toyBins } from "./toybins.js";
import { byTier, clean, keypadAsk, opts, pick, pickAsk, ri, sortRound, type Ask, type Level } from "./common.js";
import { worldGameDefiner } from "./defineGame.js";

// Chartlands (data and graphs): survey towns that collect, chart and compare. Data displays are drawn as text
// (symbols, bars, tally marks, dot plots, tables); categories are emoji, so they need no translation.

export type DatSpec =
  | { world: "dat"; family: "critters" }
  | { world: "dat"; family: "toybins" }
  | { world: "dat"; family: "laundry" }
  | { world: "dat"; family: "gate" }
  | { world: "dat"; family: "signs" }
  | { world: "dat"; family: "pens" }
  | { world: "dat"; family: "tidycart" }
  | { world: "dat"; family: "shoepairs" }
  | { world: "dat"; family: "graphgarden" }
  | { world: "dat"; family: "mysteryhoops" }
  | { world: "dat"; family: "ownrule" }
  | { world: "dat"; family: "carrollcabin" }
  | { world: "dat"; family: "hooplasso" }
  | { world: "dat"; family: "blockparade" }
  | { world: "dat"; family: "orderfill" }
  | { world: "dat"; family: "fibfinder" }
  | { world: "dat"; family: "rowseven" }
  | { world: "dat"; family: "sort"; kind: "odd" | "bins" | "name" | "count" | "venn" | "carroll" | "pairs" }
  | { world: "dat"; family: "graph"; kind: "read" | "most" | "diff" | "total" | "twoStep" | "tally" | "key" | "half" | "draw" | "table" | "fill" | "double" }
  | { world: "dat"; family: "plot"; kind: "count" | "common" | "range" | "fractionCount" }
  | { world: "dat"; family: "line"; kind: "read" | "trend" | "between" | "rise" }
  | { world: "dat"; family: "stat"; kind: "mode" | "range" | "mean" | "median" | "outlier" | "towers" | "teams" | "spread" | "weighted" }
  | { world: "dat"; family: "pie"; kind: "percent" | "missing" | "angle" }
  | { world: "dat"; family: "choose"; kind: "graphType" | "flaw" | "bias" | "question" | "steps" | "conclusion" }
  | { world: "dat"; family: "scatter"; kind: "sort" | "cause" | "third" | "line" | "feature" | "fairAverage" };

const text = (t: string) => ({ kind: "text", text: t });
const key = (rng: Rng, answer: number, prompt: string, vars: Ask["vars"], expr: string, config: Parameters<typeof keypadAsk>[5] = {}): Ask => keypadAsk(rng, answer, prompt, vars, expr, { maxLen: 6, ...config });
const yesNo = (rng: Rng, yes: boolean, prompt: string, vars: Ask["vars"], picture?: unknown): Ask => pickAsk(rng, yes ? "§dt.yes" : "§dt.no", [yes ? "§dt.no" : "§dt.yes"], prompt, vars, picture);

function distinct(correct: string, candidates: string[], count: number, fill: (k: number) => string): string[] {
  const out: string[] = [];
  for (const c of candidates) if (c !== correct && !out.includes(c) && out.length < count) out.push(c);
  for (let k = 1; out.length < count && k < 400; k++) {
    const f = fill(k);
    if (f !== correct && !out.includes(f)) out.push(f);
  }
  return out;
}
const numPick = (rng: Rng, correct: number, near: number[], prompt: string, vars: Ask["vars"], picture?: unknown): Ask =>
  pickAsk(rng, String(clean(correct)), distinct(String(clean(correct)), near.filter((n) => n >= 0).map((n) => String(clean(n))), 3, (k) => String(clean(correct + k * 2))), prompt, vars, picture);

// ---------------------------------------------------------------- categories and data displays

const FRUIT = ["🍎", "🍌", "🍇", "🍓", "🍊"];
const ANIMALS = ["🐶", "🐱", "🐰", "🐹", "🐟"];
const VEHICLES = ["🚗", "🚲", "🚌", "🚂", "🛴"];
const SPORTS = ["⚽", "🏀", "🎾", "🏐", "🏈"];
const POOLS = [FRUIT, ANIMALS, VEHICLES, SPORTS];

interface Data { cats: string[]; counts: number[] }
function data(rng: Rng, l: Level, scale = 1, minCats = 3, maxCats = 5): Data {
  const n = ri(rng, minCats, maxCats);
  const cats = shuffle(rng, pick(rng, POOLS)).slice(0, n);
  const hi = byTier(l.tier, 6, 9, 12);
  const set = new Set<number>();
  while (set.size < n) set.add(ri(rng, 1, hi) * scale);
  return { cats, counts: [...set] };
}
const tally = (n: number): string => `${"卌 ".repeat(Math.floor(n / 5))}${"|".repeat(n % 5)}`.trim();
type Form = "picto" | "bar" | "tally" | "table";
function render(d: Data, form: Form, scale = 1, symbol = "⭐"): string {
  const head = form === "picto" && scale > 1 ? `${symbol} = ${scale}\n` : form === "bar" && scale > 1 ? `█ = ${scale}\n` : "";
  return head + d.cats.map((c, i) => {
    const n = d.counts[i]!;
    const body = form === "picto" ? symbol.repeat(n / scale) : form === "bar" ? "█".repeat(n / scale) : form === "tally" ? tally(n) : `${n}`;
    return `${c} ${form === "table" ? "→ " : ""}${body}`;
  }).join("\n");
}

const COLOUR_ITEMS: [string, string, string][] = [["🔴", "red", "circle"], ["🔵", "blue", "circle"], ["🟥", "red", "square"], ["🟦", "blue", "square"], ["🟢", "green", "circle"], ["🟩", "green", "square"]];

function sort(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "odd": {
      const pool = pick(rng, POOLS);
      const other = pick(rng, POOLS.filter((p) => p !== pool));
      const three = shuffle(rng, pool).slice(0, 3);
      const odd = pick(rng, other);
      return pickAsk(rng, odd, three, "oddOneOutGroup", {}, { kind: "row", items: shuffle(rng, [...three, odd]) });
    }
    case "bins": {
      const [a, b] = shuffle(rng, [FRUIT, ANIMALS, VEHICLES, SPORTS]).slice(0, 2) as [string[], string[]];
      const ka = POOLS.indexOf(a);
      const kb = POOLS.indexOf(b);
      const names = ["fruit", "animals", "vehicles", "sports"];
      const items = [...shuffle(rng, a).slice(0, byTier(l.tier, 2, 3, 3)), ...shuffle(rng, b).slice(0, byTier(l.tier, 2, 2, 3))];
      return sortRound(shuffle(rng, items.map((e) => ({ id: e, label: e }))), [{ id: "a", label: `§dt.g.${names[ka]}`, icon: a[0]! }, { id: "b", label: `§dt.g.${names[kb]}`, icon: b[0]! }], (id) => (a.includes(id) ? "a" : "b"), "sortBins");
    }
    case "name": {
      const pool = pick(rng, POOLS);
      const names = ["fruit", "animals", "vehicles", "sports"];
      const idx = POOLS.indexOf(pool);
      return pickAsk(rng, `§dt.g.${names[idx]}`, names.filter((_, i) => i !== idx).map((n) => `§dt.g.${n}`), "nameGroup", {}, { kind: "row", items: shuffle(rng, pool).slice(0, 4) });
    }
    case "count": {
      const d = data(rng, l, 1, 2, 3);
      const items = shuffle(rng, d.cats.flatMap((c, i) => Array.from({ length: d.counts[i]! }, () => c)));
      const t = ri(rng, 0, d.cats.length - 1);
      return numPick(rng, d.counts[t]!, [d.counts[t]! + 1, d.counts[t]! - 1, d.counts[t]! + 2, items.length], "countGroup", { what: d.cats[t]! }, { kind: "row", items });
    }
    case "venn":
    case "carroll": {
      const picked = shuffle(rng, COLOUR_ITEMS.filter((c) => c[1] !== "green")).slice(0, 4);
      if (kind === "venn") {
        return sortRound(picked.map(([e]) => ({ id: e, label: e })), [{ id: "red", label: "§dt.c.red", icon: "🟥" }, { id: "blue", label: "§dt.c.blue", icon: "🟦" }], (id) => COLOUR_ITEMS.find(([e]) => e === id)![1] === "red" ? "red" : "blue", "sortColour");
      }
      const items = shuffle(rng, [...COLOUR_ITEMS, ...COLOUR_ITEMS.slice(0, 3)].map(([e]) => e)).slice(0, 8);
      const target = pick(rng, COLOUR_ITEMS.filter((c) => c[1] !== "green"));
      const answer = items.filter((e) => e === target[0]).length;
      return numPick(rng, answer, [answer + 1, answer - 1, answer + 2], "carrollCount", { what: target[0] }, { kind: "row", items });
    }
    default: {
      const pairs = ri(rng, 2, 8);
      return key(rng, pairs, "shoePairs", { shoes: pairs * 2 }, `${pairs * 2} 👟 ÷ 2`, { spread: 2 });
    }
  }
}

function graph(rng: Rng, l: Level, kind: string): Ask {
  const scale = l.lv >= 3 ? pick(rng, [2, 5, 10]) : l.lv === 2 && l.tier >= 2 ? pick(rng, [1, 2]) : 1;
  const form: Form = pick(rng, kind === "tally" ? ["tally"] : kind === "table" ? ["table"] : l.lv <= 2 ? ["picto", "bar"] : ["picto", "bar", "table"]);
  const d = data(rng, l, scale);
  const picture = text(render(d, form, scale));
  const sorted = [...d.counts].sort((a, b) => b - a);
  switch (kind) {
    case "read":
    case "tally":
    case "table": {
      const d2 = kind === "tally" ? data(rng, { ...l, tier: 2 }, 1) : d;
      const f2: Form = kind === "tally" ? "tally" : form;
      const tt = ri(rng, 0, d2.cats.length - 1);
      const vv = d2.counts[tt]!;
      return numPick(rng, vv, [vv + scale, vv - scale, vv + 1, vv * 2], "readValue", { what: d2.cats[tt]! }, text(render(d2, f2, kind === "tally" ? 1 : scale)));
    }
    case "most": {
      const best = d.cats[d.counts.indexOf(sorted[0]!)]!;
      return pickAsk(rng, best, d.cats.filter((c) => c !== best).slice(0, 3), "mostPopular", {}, picture);
    }
    case "diff": {
      const a = sorted[0]!;
      const b = sorted[sorted.length - 1]!;
      const ca = d.cats[d.counts.indexOf(a)]!;
      const cb = d.cats[d.counts.indexOf(b)]!;
      return numPick(rng, a - b, [a - b + scale, a - b - scale, a, a + b], "howManyMore", { a: ca, b: cb }, picture);
    }
    case "total": {
      const total = d.counts.reduce((x, y) => x + y, 0);
      return numPick(rng, total, [total + scale, total - scale, total + 2 * scale, total - 1], "totalAll", {}, picture);
    }
    case "twoStep": {
      const a = d.counts[0]!;
      const b = d.counts[1]!;
      const c = d.counts[2]!;
      const plus = a + b - c <= 0;
      const answer = plus ? a + b + c : a + b - c;
      return numPick(rng, answer, [answer + scale, answer - scale, a + b, a - b + c], plus ? "twoStepPlus" : "twoStepMinus", { a: d.cats[0]!, b: d.cats[1]!, c: d.cats[2]! }, picture);
    }
    case "key": {
      const k = pick(rng, [2, 5, 10]);
      const n = ri(rng, 2, 6);
      return numPick(rng, k, [1, 2, 5, 10, 20].filter((x) => x !== k), "pictoKey", { total: n * k, n }, undefined);
    }
    case "half": {
      const k = pick(rng, [2, 4, 10]);
      const full = ri(rng, 1, 5);
      const answer = full * k + k / 2;
      return numPick(rng, answer, [full * k, (full + 1) * k, full * k + k, answer + k / 2], "halfSymbol", { k }, text(`⭐ = ${k}\n${"⭐".repeat(full)}◐`));
    }
    case "draw": {
      const n = ri(rng, 3, 9);
      const k = pick(rng, [1, 2, 5]);
      const sym = (c: number): string => "⭐".repeat(c);
      const answer = sym(n);
      const wrong = distinct(answer, [sym(n + 1), sym(n - 1), sym(n * k > 9 ? 9 : n + 2)], 3, (j) => sym(n + 2 + j));
      return pickAsk(rng, answer, wrong, "drawPicto", { n: n * k, k });
    }
    case "fill": {
      const colours = d.cats.slice(0, 3);
      const counts = d.counts.slice(0, 3);
      return numPick(rng, counts[0]!, [counts[0]! + 1, counts[0]! - 1, counts[0]! + 5], "fillTable", { what: colours[0]! }, text(render({ cats: colours, counts }, "tally")));
    }
    default: {
      // double bar chart
      const cats = shuffle(rng, pick(rng, POOLS)).slice(0, 3);
      const a = cats.map(() => ri(rng, 2, 10));
      const b = cats.map(() => ri(rng, 2, 10));
      const t2 = ri(rng, 0, 2);
      const lines = cats.map((c, i) => `${c} 🟦${"█".repeat(a[i]!)} ${a[i]}\n   🟧${"█".repeat(b[i]!)} ${b[i]}`).join("\n");
      const diff = Math.abs(a[t2]! - b[t2]!);
      return numPick(rng, diff, [diff + 1, diff + 2, a[t2]!, b[t2]! + 1], "doubleDiff", { what: cats[t2]! }, text(lines));
    }
  }
}

function plot(rng: Rng, l: Level, kind: string): Ask {
  const frac = kind === "fractionCount" || l.lv >= 3;
  const values = frac ? ["1", "1¼", "1½", "1¾", "2", "2¼", "2½"] : ["3", "4", "5", "6", "7", "8"];
  const picked = frac ? values.slice(0, byTier(l.tier, 5, 6, 7)) : values;
  const counts: number[] = picked.map(() => ri(rng, 0, 4));
  if (Math.max(...counts) === 0) counts[0] = 2;
  const picture = text(picked.map((v, i) => `${v}: ${"●".repeat(counts[i]!)}`).join("\n"));
  switch (kind) {
    case "common": {
      const max = Math.max(...counts);
      if (counts.filter((c) => c === max).length > 1) counts[counts.indexOf(max)]! += 1;
      const best = picked[counts.indexOf(Math.max(...counts))]!;
      return pickAsk(rng, best, picked.filter((v) => v !== best).slice(0, 3), "plotCommon", {}, text(picked.map((v, i) => `${v}: ${"●".repeat(counts[i]!)}`).join("\n")));
    }
    case "range": {
      const present = picked.filter((_, i) => counts[i]! > 0);
      const lo = Number(present[0]!.replace("¼", ".25").replace("½", ".5").replace("¾", ".75"));
      const hi = Number(present[present.length - 1]!.replace("¼", ".25").replace("½", ".5").replace("¾", ".75"));
      const normalize = (s: string): number => Number(s.replace(/(\d)?¼/, (_, d: string | undefined) => `${d ?? 0}.25`).replace(/(\d)?½/, (_, d: string | undefined) => `${d ?? 0}.5`).replace(/(\d)?¾/, (_, d: string | undefined) => `${d ?? 0}.75`));
      void lo;
      void hi;
      const range = normalize(present[present.length - 1]!) - normalize(present[0]!);
      return pickAsk(rng, String(clean(range)), [range + 1, range - 1, range + 0.5, range + 0.25].filter((x) => x >= 0 && x !== range).slice(0, 3).map((x) => String(clean(x))), "plotRange", {}, picture);
    }
    default: {
      const t = ri(rng, 0, picked.length - 1);
      const answer = counts[t]!;
      return pickAsk(rng, String(answer), [answer + 1, answer + 2, Math.max(0, answer - 1), answer + 3].filter((x) => x !== answer).slice(0, 3).map(String), "plotCount", { at: picked[t]! }, picture);
    }
  }
}

function line(rng: Rng, l: Level, kind: string): Ask {
  const n = byTier(l.tier, 5, 5, 6);
  let v = ri(rng, 8, 20);
  const vals = Array.from({ length: n }, () => (v += ri(rng, -3, 5)));
  const table = vals.map((x, i) => `§dt.day ${i + 1}: ${x}°`).join("\n");
  switch (kind) {
    case "read": {
      const i = ri(rng, 0, n - 1);
      return numPick(rng, vals[i]!, [vals[i]! + 1, vals[i]! - 1, vals[i]! + 3, vals[Math.min(n - 1, i + 1)]!], "lineRead", { day: i + 1 }, text(table));
    }
    case "trend": {
      const rising = vals[n - 1]! - vals[0]! >= 4 && vals.every((x, i) => i === 0 || x >= vals[i - 1]!);
      const up = Array.from({ length: n }, (_, i) => 10 + i * ri(rng, 1, 3));
      const down = Array.from({ length: n }, (_, i) => 30 - i * ri(rng, 1, 3));
      const flat = Array.from({ length: n }, () => 20 + ri(rng, -1, 1));
      const bumpy = Array.from({ length: n }, (_, i) => (i % 2 === 0 ? 12 : 22));
      const choice = pick(rng, [["rising", up], ["falling", down], ["steady", flat], ["bumpy", bumpy]] as [string, number[]][]);
      void rising;
      return pickAsk(rng, `§dt.t.${choice[0]}`, ["rising", "falling", "steady", "bumpy"].filter((t) => t !== choice[0]).map((t) => `§dt.t.${t}`), "lineTrend", {}, text(choice[1].map((x, i) => `§dt.day ${i + 1}: ${x}°`).join("\n")));
    }
    case "between": {
      const a = ri(rng, 4, 14) * 2;
      const b = a + ri(rng, 1, 5) * 2;
      return key(rng, (a + b) / 2, "lineBetween", { d1: 1, d2: 2 }, `(${a} + ${b}) ÷ 2`, { spread: 2 });
    }
    default: {
      const rises = vals.slice(1).map((x, i) => x - vals[i]!);
      const max = Math.max(...rises);
      if (rises.filter((r) => r === max).length > 1 || max <= 0) return line(rng, l, kind);
      const idx = rises.indexOf(max);
      const label = (i: number): string => `§dt.day ${i + 1} → §dt.day ${i + 2}`;
      return pickAsk(rng, label(idx), rises.map((_, i) => i).filter((i) => i !== idx).slice(0, 3).map(label), "lineBiggestRise", {}, text(table));
    }
  }
}

function stat(rng: Rng, l: Level, kind: string): Ask {
  const n = byTier(l.tier, 5, 7, 7);
  const list = (lo = 1, hi = 20): number[] => Array.from({ length: n }, () => ri(rng, lo, hi));
  switch (kind) {
    case "mode": {
      const base = list(1, 9);
      const m = pick(rng, base);
      const withMode = [...base.filter((x) => x !== m), m, m, m].slice(0, n + 1);
      const counts = new Map<number, number>();
      withMode.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1));
      const top = Math.max(...counts.values());
      if ([...counts.values()].filter((c) => c === top).length > 1) return stat(rng, l, kind);
      const mode = [...counts].find(([, c]) => c === top)![0];
      return numPick(rng, mode, [Math.max(...withMode), Math.min(...withMode), mode + 1, mode - 1], "findMode", { data: shuffle(rng, withMode).join(", ") });
    }
    case "range": {
      const d = list(2, 30);
      const range = Math.max(...d) - Math.min(...d);
      return key(rng, range, "findRange", { data: d.join(", ") }, `${Math.max(...d)} − ${Math.min(...d)}`, { spread: 3 });
    }
    case "mean": {
      const mean = ri(rng, 4, 15);
      const d = list(Math.max(1, mean - 4), mean + 4);
      d[d.length - 1] = d[d.length - 1]! + (mean * n - d.reduce((a, b) => a + b, 0));
      if (d.some((x) => x < 0)) return stat(rng, l, kind);
      return key(rng, mean, "findMean", { data: d.join(", ") }, `${d.reduce((a, b) => a + b, 0)} ÷ ${n}`, { spread: 2 });
    }
    case "median": {
      const m = n % 2 === 1 ? n : n - 1;
      const d = Array.from({ length: m }, () => ri(rng, 1, 30));
      const sorted = [...d].sort((a, b) => a - b);
      return key(rng, sorted[(m - 1) / 2]!, "findMedian", { data: d.join(", ") }, "median = ?", { spread: 3 });
    }
    case "outlier": {
      const d = [ri(rng, 10, 14), ri(rng, 10, 14), ri(rng, 11, 15), ri(rng, 10, 14), ri(rng, 40, 60)];
      return pickAsk(rng, "§dt.avg.median", ["§dt.avg.mean", "§dt.avg.range"], "bestAverage", { data: shuffle(rng, d).join(", ") });
    }
    case "towers": {
      const mean = ri(rng, 3, 8);
      const d = Array.from({ length: 4 }, () => ri(rng, mean - 2, mean + 2));
      d[3] = d[3]! + mean * 4 - d.reduce((a, b) => a + b, 0);
      if (d.some((x) => x < 1)) return stat(rng, l, kind);
      return key(rng, mean, "levelTowers", { data: d.join(", ") }, `(${d.join(" + ")}) ÷ 4`, { spread: 2 });
    }
    case "teams": {
      const a = Array.from({ length: 5 }, () => ri(rng, 4, 12));
      const b = Array.from({ length: 5 }, () => ri(rng, 4, 12));
      const ma = a.reduce((x, y) => x + y, 0) / 5;
      const mb = b.reduce((x, y) => x + y, 0) / 5;
      if (ma === mb) return stat(rng, l, kind);
      return pickAsk(rng, ma > mb ? "A" : "B", [ma > mb ? "B" : "A"], "betterTeam", { a: a.join(", "), b: b.join(", ") });
    }
    case "spread": {
      const mean = ri(rng, 8, 14);
      const a = [mean - 1, mean, mean + 1, mean, mean];
      const b = [mean - 5, mean + 5, mean, mean - 4, mean + 4];
      const swap = rng() < 0.5;
      return pickAsk(rng, swap ? "A" : "B", [swap ? "B" : "A"], "biggerSpread", { a: (swap ? b : a).join(", "), b: (swap ? a : b).join(", "), mean });
    }
    default: {
      const wTest = pick(rng, [20, 30, 40]);
      const test = ri(rng, 5, 10) * 10;
      const hw = test + pick(rng, [-20, -10, 10, 20]);
      const wHw = 100 - wTest;
      return key(rng, (test * wTest + hw * wHw) / 100, "weightedScore", { test, wTest, hw, wHw }, `(${test} × ${wTest} + ${hw} × ${wHw}) ÷ 100`, { dot: true, places: 1, spread: 3 });
    }
  }
}

function pie(rng: Rng, l: Level, kind: string): Ask {
  const colours = ["🟥", "🟦", "🟩", "🟨"];
  const parts = pick(rng, [[50, 25, 25], [50, 30, 20], [40, 40, 20], [25, 25, 50], [60, 30, 10]]) as number[];
  const picture = (hide?: number): string => parts.map((p, i) => `${colours[i]} ${i === hide ? "?" : `${p}%`}`).join("   ");
  switch (kind) {
    case "percent": {
      const fracs: [string, number][] = [["1/2", 50], ["1/4", 25], ["3/4", 75], ["1/5", 20], ["1/10", 10], ["2/5", 40]];
      const [f, p] = pick(rng, fracs);
      return key(rng, p, "pieFraction", { f }, `${f} = ?%`, { suffix: "%", spread: 10 });
    }
    case "missing": {
      const hide = ri(rng, 0, 2);
      return key(rng, parts[hide]!, "pieMissing", {}, picture(hide), { suffix: "%", spread: 10 });
    }
    default: {
      const p = pick(rng, [10, 20, 25, 30, 40, 50, 75]);
      return key(rng, (p * 360) / 100, "pieAngle", { p }, `${p}% × 360°`, { suffix: "°", spread: 20 });
    }
  }
}

const GRAPH_KINDS = ["line", "bar", "pie", "double", "scatter", "picto"];
const GRAPH_FOR: Record<string, string> = { temp: "line", pets: "bar", pizza: "pie", groups: "double", heights: "scatter", fruit: "picto" };
const FLAWS: [string, string][] = [["axisStart", "truncated"], ["lunchline", "biased"], ["uneven", "uneven"], ["tiny", "unlabelled"]];
const BIAS: [string, boolean][] = [["gym", false], ["allSchool", true], ["friends", false], ["random", true], ["cafe", false], ["draw", true]];
const QUESTIONS: [string, string][] = [["good1", "vague1"], ["good2", "vague2"], ["good3", "vague3"]];
const CORR: [string, string][] = [["height", "positive"], ["study", "positive"], ["iceTemp", "positive"], ["coats", "negative"], ["speed", "negative"], ["shoe", "none"], ["month", "none"]];
const THIRD: [string, string][] = [["ice", "hot"], ["shoeRead", "age"], ["fire", "size"]];

function choose(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "graphType": {
      const [s, g] = pick(rng, Object.entries(GRAPH_FOR));
      return pickAsk(rng, `§dt.gt.${g}`, shuffle(rng, GRAPH_KINDS.filter((x) => x !== g)).slice(0, 3).map((x) => `§dt.gt.${x}`), "bestGraph", { $s: `dt.gs.${s}` });
    }
    case "flaw": {
      const [s, f] = pick(rng, FLAWS);
      return pickAsk(rng, `§dt.fl.${f}`, FLAWS.filter(([, x]) => x !== f).map(([, x]) => `§dt.fl.${x}`), "graphFlaw", { $s: `dt.fs.${s}` });
    }
    case "bias": {
      const [s, fair] = pick(rng, BIAS);
      return yesNo(rng, fair, "fairSample", { $s: `dt.bs.${s}` });
    }
    case "question": {
      const [good, vague] = pick(rng, QUESTIONS);
      return pickAsk(rng, `§dt.qs.${good}`, [`§dt.qs.${vague}`], "betterQuestion", {});
    }
    case "steps": {
      const steps = ["ask", "collect", "show", "conclude"];
      const labels = steps.map((s) => `§dt.st.${s}`);
      return { game: "order", payload: { items: opts(shuffle(rng, labels)), dir: "asc" }, correctId: labels.join(","), options: opts([labels.join(","), [...labels].reverse().join(","), [labels[1]!, labels[0]!, labels[2]!, labels[3]!].join(",")]), prompt: "orderSteps", vars: {} };
    }
    default: {
      const right = rng() < 0.5;
      return yesNo(rng, right, "conclusionFits", { $c: right ? "dt.cs.fits" : "dt.cs.beyond" });
    }
  }
}

function scatter(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "sort": {
      const chosen = shuffle(rng, CORR).slice(0, byTier(l.tier, 4, 5, 6));
      return sortRound(chosen.map(([s]) => ({ id: s, label: `§dt.cr.${s}` })), [{ id: "positive", label: "§dt.positive", icon: "📈" }, { id: "negative", label: "§dt.negative", icon: "📉" }, { id: "none", label: "§dt.noCorr", icon: "🌫️" }], (id) => CORR.find(([s]) => s === id)![1], "corrSort");
    }
    case "cause": {
      const [s] = pick(rng, THIRD);
      return yesNo(rng, false, "causeQ", { $s: `dt.ts.${s}` });
    }
    case "third": {
      const [s, t] = pick(rng, THIRD);
      return pickAsk(rng, `§dt.th.${t}`, THIRD.filter(([, x]) => x !== t).map(([, x]) => `§dt.th.${x}`).concat("§dt.th.luck"), "hiddenThird", { $s: `dt.ts.${s}` });
    }
    case "line": {
      const k = ri(rng, 2, 4);
      const x = ri(rng, 5, 12);
      return key(rng, k * x, "bestFitRead", { k, x }, `${k} × ${x}`, { spread: k });
    }
    case "feature": {
      return pickAsk(rng, "§dt.positive", ["§dt.negative", "§dt.noCorr"], "scatterDescribe", {}, text("📈 ↗"));
    }
    default: {
      const fair = rng() < 0.5;
      return yesNo(rng, fair, "fairAverage", { $a: fair ? "dt.fa.fair" : "dt.fa.unfair" });
    }
  }
}

export function rollChartlands(spec: DatSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "critters": return critterRow(rng, l);
    case "toybins": return toyBins(rng, l);
    case "laundry": return laundry(rng, l);
    case "gate": return gate(rng, l);
    case "signs": return signs(rng, l);
    case "pens": return pens(rng, l);
    case "tidycart": return tidycart(rng, l);
    case "shoepairs": return shoepairs(rng, l);
    case "graphgarden": return graphgarden(rng, l);
    case "mysteryhoops": return mysteryHoops(rng, l);
    case "ownrule": return ownRule(rng, l);
    case "carrollcabin": return carrollCabin(rng, l);
    case "hooplasso": return hoopLasso(rng, l);
    case "blockparade": return blockParade(rng, l);
    case "orderfill": return orderFill(rng, l);
    case "sort": return sort(rng, l, spec.kind);
    case "graph": return graph(rng, l, spec.kind);
    case "fibfinder": return fibFinder(rng, l);
    case "rowseven": return rowsEven(rng, l);
    case "plot": return plot(rng, l, spec.kind);
    case "line": return line(rng, l, spec.kind);
    case "stat": return stat(rng, l, spec.kind);
    case "pie": return pie(rng, l, spec.kind);
    case "choose": return choose(rng, l, spec.kind);
    case "scatter": return scatter(rng, l, spec.kind);
  }
}

void opts;
void byTier;

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollChartlands);
