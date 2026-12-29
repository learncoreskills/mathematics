import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, clean, fixed, keypadAsk, opts, pick, pickAsk, ri, sortRound, type Ask, type Level } from "./common.js";
import { gateSorter } from "./gatesorter.js";
import { jobDocks } from "./jobdocks.js";
import { seesaw } from "./seesaw.js";
import { springPads } from "./springpads.js";
import { windyRoof } from "./windy.js";
import { tipJug } from "./tipjug.js";
import { cupMatch } from "./cupmatch.js";
import { fitMiddle } from "./fitmiddle.js";
import { parcelParade } from "./parcelparade.js";
import { sizeTrain } from "./sizetrain.js";
import { lengthLadder } from "./lengthladder.js";
import { startLine } from "./startline.js";
import { clueLineup } from "./cluelineup.js";
import { willItFit } from "./willitfit.js";
import { helperStick } from "./helperstick.js";
import { cubeCount } from "./cubecount.js";
import { cubePath } from "./cubepath.js";
import { mindGap } from "./mindgap.js";
import { clipGuess } from "./clipguess.js";
import { bigUnit } from "./bigunit.js";
import { balanceSay } from "./balancesay.js";
import { mysteryParcel } from "./mysteryparcel.js";
import { cubeBalance } from "./cubebalance.js";
import { wordWagons } from "./wordwagons.js";
import { weighOff } from "./weighoff.js";
import { pourShow } from "./pourshow.js";
import { bottleStory } from "./bottlestory.js";
import { fibFact } from "./fibfact.js";
import { zoomTool } from "./zoomtool.js";
import { toolPairs } from "./toolpairs.js";
import { worldGameDefiner } from "./defineGame.js";

// Metrovia (measurement): a harbour workshop of rulers, scales and jugs. One generator per family; the activity
// picks the family and its settings, the continent (grade) and tier set how big the numbers get.

export type MeaSpec =
  | { world: "mea"; family: "jobdocks" }
  | { world: "mea"; family: "wordwagons" }
  | { world: "mea"; family: "gatesorter" }
  | { world: "mea"; family: "startline" }
  | { world: "mea"; family: "lengthladder" }
  | { world: "mea"; family: "cluelineup" }
  | { world: "mea"; family: "willitfit" }
  | { world: "mea"; family: "helperstick" }
  | { world: "mea"; family: "cubecount" }
  | { world: "mea"; family: "cubepath" }
  | { world: "mea"; family: "mindgap" }
  | { world: "mea"; family: "clipguess" }
  | { world: "mea"; family: "bigunit" }
  | { world: "mea"; family: "balancesay" }
  | { world: "mea"; family: "mysteryparcel" }
  | { world: "mea"; family: "cubebalance" }
  | { world: "mea"; family: "weighoff" }
  | { world: "mea"; family: "pourshow" }
  | { world: "mea"; family: "bottlestory" }
  | { world: "mea"; family: "fibfact" }
  | { world: "mea"; family: "seesaw" }
  | { world: "mea"; family: "springpads" }
  | { world: "mea"; family: "windy" }
  | { world: "mea"; family: "tipjug" }
  | { world: "mea"; family: "cupmatch" }
  | { world: "mea"; family: "fitmiddle" }
  | { world: "mea"; family: "parcelparade" }
  | { world: "mea"; family: "sizetrain" }
  | { world: "mea"; family: "zoomtool" }
  | { world: "mea"; family: "toolpairs" }
  | { world: "mea"; family: "words"; kind: "attr" | "wordSort" | "compare" | "order" | "middle" | "tool" | "count" | "mistake" | "estUnits" | "fullness" }
  | { world: "mea"; family: "scale"; kind: "ruler" | "kitchen" | "jug" | "thermo" | "weather" | "steps" | "unlabelled" }
  | { world: "mea"; family: "convert"; kind: "link" | "convert" | "mixed" | "ladder" | "unit" | "estimate" | "customary" | "pace" | "speedConv" | "density" }
  | { world: "mea"; family: "shape"; kind: "perim" | "polygon" | "perimMissing" | "rectilinear" | "areaCount" | "areaRect" | "areaL" | "areaPerim" | "fenceBudget" | "areaMissing" | "parallelogram" | "triangle" | "volume" | "compound" | "mlcm3" | "layers" | "prismSort" | "triPrism" | "cylinder" }
  | { world: "mea"; family: "circle"; kind: "pi" | "circumference" | "area" | "rVsD" | "compare" | "parts" }
  | { world: "mea"; family: "rate"; kind: "speed" | "distance" | "time" | "dst" };

const uniq = <T>(items: T[]): T[] => [...new Set(items)];
const text = (t: string) => ({ kind: "text", text: t });
const row = (items: string[]) => ({ kind: "row", items });
const key = (rng: Rng, answer: number, prompt: string, vars: Ask["vars"], expr: string, config: Parameters<typeof keypadAsk>[5] = {}): Ask => keypadAsk(rng, answer, prompt, vars, expr, { maxLen: 7, ...config });

/** `count` distinct labels different from `correct`: candidates first, then fillers. */
function distinct(correct: string, candidates: string[], count: number, fill: (k: number) => string): string[] {
  const out: string[] = [];
  for (const c of candidates) if (c !== correct && !out.includes(c) && out.length < count) out.push(c);
  for (let k = 1; out.length < count && k < 400; k++) {
    const f = fill(k);
    if (f !== correct && !out.includes(f)) out.push(f);
  }
  return out;
}

/** Numeric pick with unit suffix: the right number among near misses. */
function numPick(rng: Rng, correct: number, near: number[], prompt: string, vars: Ask["vars"], picture?: unknown, unit = ""): Ask {
  const show = (n: number): string => `${clean(n)}${unit}`;
  const wrong = distinct(show(correct), near.filter((n) => n >= 0).map(show), 3, (k) => show(correct + k * (Math.abs(near[0]! - correct) || 1)));
  return pickAsk(rng, show(correct), wrong, prompt, vars, picture);
}

// ---------------------------------------------------------------- words, comparing and ordering

const ATTRS = ["length", "weight", "capacity"] as const;
const UNIT_EMOJI: Record<string, string> = { length: "🟦", weight: "🧱", capacity: "🥛" };
const QUESTIONS: [string, string][] = [["rope", "length"], ["bag", "weight"], ["jug", "capacity"], ["tower", "length"], ["melon", "weight"], ["bath", "capacity"], ["pencil", "length"], ["backpack", "weight"], ["pool", "capacity"], ["road", "length"]];
const SIZE_WORDS: [string, string][] = [["long", "length"], ["short", "length"], ["tall", "length"], ["heavy", "weight"], ["light", "weight"], ["full", "capacity"], ["empty", "capacity"]];
const TOOLS: [string, string][] = [["length", "ruler"], ["weight", "scale"], ["capacity", "jug"], ["temperature", "thermometer"], ["time", "clock"]];

function words(rng: Rng, l: Level, kind: string): Ask {
  const attr = pick(rng, [...ATTRS]);
  const unit = UNIT_EMOJI[attr]!;
  const counts = (n: number): number[] => {
    const set = new Set<number>();
    while (set.size < n) set.add(ri(rng, 2, byTier(l.tier, 7, 9, 12)));
    return [...set];
  };
  switch (kind) {
    case "attr": {
      const [q, a] = pick(rng, QUESTIONS);
      return pickAsk(rng, `§me.a.${a}`, ["length", "weight", "capacity", "temperature"].filter((x) => x !== a).slice(0, 3).map((x) => `§me.a.${x}`), "attrQ", { $q: `me.q.${q}` });
    }
    case "wordSort": {
      const chosen = shuffle(rng, SIZE_WORDS).slice(0, byTier(l.tier, 4, 5, 6));
      const items = chosen.map(([w]) => ({ id: w!, label: `§me.s.${w}` }));
      return sortRound(items, ATTRS.map((a) => ({ id: a, label: `§me.a.${a}`, icon: a === "length" ? "📏" : a === "weight" ? "⚖️" : "🥛" })), (id) => chosen.find(([w]) => w === id)![1], "wordSort");
    }
    case "compare": {
      const [a, b] = counts(2) as [number, number];
      const dirs: Record<string, [string, string]> = { length: ["longer", "shorter"], weight: ["heavier", "lighter"], capacity: ["more", "less"] };
      const big = rng() < 0.5;
      const word = dirs[attr]![big ? 0 : 1];
      const first = big ? a > b : a < b;
      return pickAsk(rng, first ? "§me.first" : "§me.second", [first ? "§me.second" : "§me.first"], "compareQ", { $w: `me.w.${word}` }, row([unit.repeat(a), unit.repeat(b)]));
    }
    case "order": {
      const n = byTier(l.tier, 3, 4, 5);
      const labels = counts(n).map((c) => unit.repeat(c));
      const sorted = [...labels].sort((x, y) => x.length - y.length);
      return { game: "order", payload: { items: opts(shuffle(rng, labels)), dir: "asc" }, correctId: sorted.join(","), options: opts([sorted.join(","), [...sorted].reverse().join(","), [...sorted.slice(1), sorted[0]!].join(",")]), prompt: "orderSize", vars: {} };
    }
    case "middle": {
      const [a, b, c] = counts(3).sort((x, y) => x - y) as [number, number, number];
      const labels = shuffle(rng, [a, b, c]).map((n) => unit.repeat(n));
      return pickAsk(rng, unit.repeat(b), labels.filter((x) => x !== unit.repeat(b)), "middleQ", {});
    }
    case "tool": {
      const [a, t] = pick(rng, TOOLS);
      return pickAsk(rng, `§me.t.${t}`, TOOLS.filter(([, x]) => x !== t).slice(0, 3).map(([, x]) => `§me.t.${x}`), "toolQ", { $a: `me.a.${a}` });
    }
    case "count": {
      const n = ri(rng, 3, byTier(l.tier, 8, 12, 16));
      return pickAsk(rng, n, [n + 1, n - 1, n + 2].filter((x) => x > 0), "unitsCount", {}, { kind: "dots", count: n, emoji: "🟦" });
    }
    case "mistake": {
      const right = "§me.m.good";
      return pickAsk(rng, right, ["§me.m.gap", "§me.m.overlap", "§me.m.late"], "mistakeHunt", {});
    }
    case "estUnits": {
      const n = ri(rng, 6, byTier(l.tier, 14, 20, 24));
      const ranges = [5, 10, 20, 30].filter((r) => Math.abs(r - n) !== Math.abs(r - 5));
      const all = [5, 10, 20, 30];
      const best = all.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
      void ranges;
      return pickAsk(rng, `§me.about ${best}`, all.filter((x) => x !== best).map((x) => `§me.about ${x}`), "estUnits", {}, { kind: "dots", count: n, emoji: "📎" });
    }
    default: {
      // fullness
      const level = pick(rng, [0, 4, 8, ...(l.tier >= 2 ? [6] : [])]);
      const bar = "🟦".repeat(level) + "⬜".repeat(8 - level);
      const word = level === 0 ? "empty" : level === 8 ? "full" : level === 4 ? "half" : "mostly";
      return pickAsk(rng, `§me.f.${word}`, ["empty", "half", "full", "mostly"].filter((x) => x !== word).slice(0, 3).map((x) => `§me.f.${x}`), "fullQ", {}, text(bar));
    }
  }
}

// ---------------------------------------------------------------- reading scales

function scale(rng: Rng, l: Level, kind: string): Ask {
  const line = (labels: string[], marker: number) => ({ kind: "line", ticks: labels.map((label) => ({ label })), marker });
  switch (kind) {
    case "ruler": {
      const len = ri(rng, 3, byTier(l.tier, 10, 14, 18));
      const ticks = Array.from({ length: Math.min(20, len + 3) }, (_, i) => String(i));
      return numPick(rng, len, [len + 1, len - 1, len + 2], "rulerQ", {}, line(ticks, len), " cm");
    }
    case "kitchen":
    case "jug": {
      const unit = kind === "kitchen" ? "g" : "ml";
      const step = pick(rng, [100, 250, 500]);
      const n = Math.min(10, Math.round(2000 / step));
      const ticks = Array.from({ length: n + 1 }, (_, i) => String(i * step));
      const k = ri(rng, 1, n);
      return numPick(rng, k * step, [(k + 1) * step, (k - 1) * step, k * step + step / 2].filter((v) => v >= 0), kind === "kitchen" ? "kitchenQ" : "jugQ", {}, line(ticks, k), ` ${unit}`);
    }
    case "thermo": {
      const v = ri(rng, 2, 36);
      return numPick(rng, v, [v + 1, v - 1, v + 2, v - 2], "thermoQ", {}, { kind: "temp", min: 0, max: 40, value: v }, " °C");
    }
    case "weather": {
      const v = ri(rng, 0, 38);
      const word = v < 8 ? "cold" : v < 18 ? "cool" : v < 28 ? "warm" : "hot";
      return pickAsk(rng, `§me.wx.${word}`, ["cold", "cool", "warm", "hot"].filter((x) => x !== word).map((x) => `§me.wx.${x}`), "weatherQ", {}, { kind: "temp", min: 0, max: 40, value: v });
    }
    case "steps": {
      const step = pick(rng, [2, 5, 10]);
      const ticks = Array.from({ length: 11 }, (_, i) => String(i * step));
      const k = ri(rng, 1, 10);
      return numPick(rng, k * step, [k * step + 1, k * step - 1, (k + 1) * step, k * step - step], "stepsQ", { step }, line(ticks, k));
    }
    default: {
      // unlabelled divisions
      const parts = pick(rng, [4, 5, 10]);
      const end = pick(rng, [100, 200, 1000].filter((e) => (e / parts) % 1 === 0));
      const stepV = end / parts;
      const ticks = Array.from({ length: parts + 1 }, (_, i) => (i === 0 ? "0" : i === parts ? String(end) : ""));
      const k = ri(rng, 1, parts - 1);
      return numPick(rng, k * stepV, [(k + 1) * stepV, (k - 1) * stepV, k * stepV + stepV / 2, parts * stepV - k * stepV].filter((v) => v !== k * stepV), "unlabelledQ", { parts, end }, line(ticks, k));
    }
  }
}

// ---------------------------------------------------------------- conversions, units, estimates

const SENSIBLE: [string, string][] = [["flour", "kg"], ["medicine", "ml"], ["door", "m"], ["pencil", "cm"], ["bath", "l"], ["ant", "mm"], ["city", "km"], ["apple", "g"], ["juice", "l"], ["desk", "cm"]];
const BENCH: [string, number, string][] = [["door", 2, "m"], ["bottle", 1, "l"], ["desk", 120, "cm"], ["pencil", 15, "cm"], ["apple", 150, "g"], ["room", 8, "m"], ["car", 1500, "kg"], ["spoon", 5, "ml"]];
const CUSTOM: [string, number, string][] = [["inch", 2.5, "cm"], ["foot", 30, "cm"], ["mile", 1.6, "km"], ["pound", 450, "g"], ["pint", 500, "ml"]];

function convert(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "link": {
      const [a, b, f] = pick(rng, [["m", "cm", 100], ["cm", "mm", 10], ["kg", "g", 1000], ["l", "ml", 1000], ["km", "m", 1000]] as [string, string, number][]);
      return pickAsk(rng, f, [10, 100, 1000, 60].filter((x) => x !== f).slice(0, 3), "linkQ", { a, b });
    }
    case "convert": {
      const pairs: [string, string, number][] = [["m", "cm", 100], ["cm", "mm", 10], ["kg", "g", 1000], ["l", "ml", 1000], ["km", "m", 1000]];
      const [a, b, f] = pick(rng, pairs);
      const down = l.lv <= 3 ? true : rng() < 0.5;
      if (down) {
        const decimals = l.lv >= 4 && rng() < 0.6;
        const n = decimals ? ri(rng, 11, 99) / 10 : ri(rng, 2, 9);
        return key(rng, clean(n * f), "convertQ", { n, a, b }, `${n} ${a} → ? ${b}`, { dot: true, places: 0, suffix: b, spread: f });
      }
      const n = ri(rng, 2, 9) * (f / 10) * pick(rng, [1, 5, 10]) / 1;
      const answer = clean(n / f);
      return key(rng, answer, "convertQ", { n, a: b, b: a }, `${n} ${b} → ? ${a}`, { dot: true, places: String(answer).includes(".") ? String(answer).split(".")[1]!.length : 0, suffix: a, spread: 1 });
    }
    case "mixed": {
      if (rng() < 0.6) {
        const m1 = ri(rng, 1, 4);
        const c1 = ri(rng, 1, 9) * 10;
        const m2 = ri(rng, 1, 3);
        const c2 = ri(rng, 1, 9) * 5 + 50;
        return key(rng, m1 * 100 + c1 + m2 * 100 + c2, "mixedAdd", {}, `${m1} m ${c1} cm + ${m2} m ${c2} cm`, { suffix: "cm", spread: 10 });
      }
      const k1 = ri(rng, 2, 5);
      const g = pick(rng, [250, 500, 750]);
      const sub = ri(rng, 1, k1 - 1);
      return key(rng, k1 * 1000 - (sub * 1000 + g), "mixedSub", {}, `${k1} kg − ${sub} kg ${g} g`, { suffix: "g", spread: 100 });
    }
    case "ladder": {
      const n = pick(rng, [2500, 4000, 750, 12000, 3200]);
      const answer = clean(n / 1000);
      return key(rng, answer, "ladderQ", { n }, `${n} mm → ? m`, { dot: true, places: String(answer).includes(".") ? String(answer).split(".")[1]!.length : 0, suffix: "m", spread: 1 });
    }
    case "unit": {
      const [o, u] = pick(rng, SENSIBLE);
      const units = ["mm", "cm", "m", "km", "g", "kg", "ml", "l"];
      const same = units.filter((x) => (["mm", "cm", "m", "km"].includes(u!) ? ["mm", "cm", "m", "km"] : ["g", "kg"].includes(u!) ? ["g", "kg"] : ["ml", "l"]).includes(x) && x !== u);
      const others = shuffle(rng, units.filter((x) => x !== u && !same.includes(x)));
      return pickAsk(rng, u!, [...same, ...others].slice(0, 3), "unitQ", { $o: `me.o.${o}` });
    }
    case "estimate": {
      const [o, v, u] = pick(rng, BENCH);
      const show = (n: number): string => `${clean(n)} ${u}`;
      return pickAsk(rng, show(v), [v * 10, v / 10, v * 100].map(show), "benchQ", { $o: `me.o.${o}` });
    }
    case "customary": {
      const [o, v, u] = pick(rng, CUSTOM);
      const show = (n: number): string => `${clean(n)} ${u}`;
      return pickAsk(rng, show(v), [v * 10, v / 10, v * 2].map(show), "customaryQ", { $o: `me.c.${o}` });
    }
    case "pace": {
      const cm = pick(rng, [50, 60, 75, 80]);
      const paces = ri(rng, 4, 20);
      return key(rng, clean((cm * paces) / 100), "paceQ", { cm, paces }, `${paces} × ${cm} cm`, { dot: true, places: 2, suffix: "m", spread: 2 });
    }
    case "speedConv": {
      if (rng() < 0.5) {
        const v = pick(rng, [18, 36, 54, 72, 90, 108]);
        return key(rng, v / 3.6, "speedConvQ", { v, from: "km/h", to: "m/s" }, `${v} km/h → ? m/s`, { suffix: "m/s", spread: 3 });
      }
      const v = pick(rng, [5, 10, 15, 20, 25, 30]);
      return key(rng, v * 3.6, "speedConvQ", { v, from: "m/s", to: "km/h" }, `${v} m/s → ? km/h`, { suffix: "km/h", dot: true, places: 0, spread: 5 });
    }
    default: {
      // density
      const d = pick(rng, [2, 3, 5, 8]);
      const v = pick(rng, [4, 5, 10, 20]);
      return rng() < 0.5 ? key(rng, d, "densityQ", { m: d * v, v }, `${d * v} g ÷ ${v} cm³`, { suffix: "g/cm³", spread: 2 }) : key(rng, d * v, "massQ", { d, v }, `${d} g/cm³ × ${v} cm³`, { suffix: "g", spread: 5 });
    }
  }
}

// ---------------------------------------------------------------- perimeter, area, volume

function shape(rng: Rng, l: Level, kind: string): Ask {
  const dim = (): number => ri(rng, 2, byTier(l.tier, 9, 14, 20));
  switch (kind) {
    case "perim": {
      const a = dim();
      const b = dim();
      return key(rng, 2 * (a + b), "perimQ", { a, b }, `2 × (${a} + ${b})`, { suffix: "cm", spread: 4 });
    }
    case "polygon": {
      const sides = Array.from({ length: ri(rng, 4, 6) }, () => ri(rng, 2, 12));
      return key(rng, sides.reduce((x, y) => x + y, 0), "polygonQ", {}, sides.join(" + "), { suffix: "cm", spread: 4 });
    }
    case "perimMissing": {
      const a = dim();
      const b = dim();
      return key(rng, b, "perimMissingQ", { p: 2 * (a + b), a }, `${a} + ☐ = ${a + b}`, { suffix: "cm", spread: 3 });
    }
    case "rectilinear": {
      const W = ri(rng, 6, 12);
      const H = ri(rng, 5, 10);
      const w = ri(rng, 2, W - 2);
      const h = ri(rng, 2, H - 2);
      const sides = [W, H - h, W - w, h, w, H];
      return key(rng, 2 * (W + H), "rectilinearQ", { sides: sides.join(", ") }, sides.join(" + "), { suffix: "cm", spread: 4 });
    }
    case "areaCount": {
      const n = ri(rng, 4, byTier(l.tier, 12, 16, 20));
      return pickAsk(rng, n, [n + 1, n - 1, n + 2].filter((x) => x > 0), "areaCount", {}, { kind: "dots", count: n, emoji: "🟩" });
    }
    case "areaRect": {
      const a = ri(rng, 2, byTier(l.tier, 6, 9, 12));
      const b = ri(rng, 2, byTier(l.tier, 6, 9, 12));
      return key(rng, a * b, "areaRectQ", { a, b }, `${a} × ${b}`, { suffix: "cm²", spread: 4 });
    }
    case "areaL": {
      const a = ri(rng, 4, 9);
      const b = ri(rng, 2, 4);
      const c = ri(rng, 2, 4);
      const d = ri(rng, 2, 5);
      return key(rng, a * b + c * d, "areaLQ", { a, b, c, d }, `${a} × ${b} + ${c} × ${d}`, { suffix: "cm²", spread: 4 });
    }
    case "areaPerim": {
      const A = pick(rng, [24, 36, 48, 60]);
      const pairs: [number, number][] = [];
      for (let w = 1; w * w <= A; w++) if (A % w === 0) pairs.push([A / w, w]);
      const [p, q] = pick(rng, pairs.length > 2 ? pairs.slice(1) : pairs);
      return key(rng, 2 * (p + q), "areaPerimQ", { A, p, q }, `2 × (${p} + ${q})`, { suffix: "cm", spread: 4 });
    }
    case "fenceBudget": {
      const A = pick(rng, [24, 36, 48]);
      const pairs: [number, number][] = [];
      for (let w = 1; w * w <= A; w++) if (A % w === 0) pairs.push([A / w, w]);
      const label = ([p, q]: [number, number]): string => `${p} × ${q}`;
      const best = pairs[pairs.length - 1]!;
      return pickAsk(rng, label(best), pairs.filter((x) => x !== best).slice(0, 3).map(label), "fenceBudgetQ", { A });
    }
    case "areaMissing": {
      const a = ri(rng, 3, 12);
      const b = ri(rng, 2, 9);
      return key(rng, b, "areaMissingQ", { A: a * b, a }, `${a} × ☐ = ${a * b}`, { suffix: "cm", spread: 3 });
    }
    case "parallelogram": {
      const b = ri(rng, 3, 12);
      const h = ri(rng, 2, 9);
      return key(rng, b * h, "parallelogramQ", { b, h, s: h + ri(rng, 1, 3) }, `${b} × ${h}`, { suffix: "cm²", spread: 4 });
    }
    case "triangle": {
      const b = ri(rng, 2, 8) * 2;
      const h = ri(rng, 2, 9);
      return key(rng, (b * h) / 2, "triangleQ", { b, h }, `½ × ${b} × ${h}`, { suffix: "cm²", spread: 4 });
    }
    case "volume": {
      const a = ri(rng, 2, 8);
      const b = ri(rng, 2, 6);
      const c = ri(rng, 2, 5);
      return key(rng, a * b * c, "volumeQ", { a, b, c }, `${a} × ${b} × ${c}`, { suffix: "cm³", spread: 6 });
    }
    case "compound": {
      const a = ri(rng, 2, 6);
      const b = ri(rng, 2, 5);
      const c = ri(rng, 2, 4);
      const d = ri(rng, 2, 5);
      return key(rng, a * b * c + d * b * c, "compoundQ", { a, b, c, d }, `${a} × ${b} × ${c} + ${d} × ${b} × ${c}`, { suffix: "cm³", spread: 6 });
    }
    case "mlcm3": {
      if (rng() < 0.5) {
        const v = 250 * ri(rng, 1, 6);
        return key(rng, v, "mlcm3Q", { v, from: "ml" }, `${v} ml → ? cm³`, { suffix: "cm³", spread: 50 });
      }
      const v = ri(rng, 1, 5);
      return key(rng, v * 1000, "mlcm3Q", { v, from: "l" }, `${v} l → ? cm³`, { suffix: "cm³", spread: 500 });
    }
    case "layers": {
      const a = ri(rng, 2, 6);
      const b = ri(rng, 2, 6);
      const h = ri(rng, 2, 6);
      return key(rng, a * b * h, "layersQ", { base: a * b, h }, `${a * b} × ${h}`, { suffix: "cm³", spread: 6 });
    }
    case "prismSort": {
      const solids: [string, boolean][] = [["cube", true], ["cuboid", true], ["triPrism", true], ["cylinder", false], ["cone", false], ["sphere", false], ["pyramid", false]];
      const chosen = shuffle(rng, solids).slice(0, 5);
      if (!chosen.some(([, p]) => p)) chosen[0] = solids[0]!;
      if (!chosen.some(([, p]) => !p)) chosen[1] = solids[3]!;
      const items = chosen.map(([s]) => ({ id: s, label: `§me.sol.${s}` }));
      return sortRound(uniq(items.map((i) => i.id)).map((id) => items.find((i) => i.id === id)!), [{ id: "prism", label: "§me.prism", icon: "📦" }, { id: "not", label: "§me.notPrism", icon: "🚫" }], (id) => (solids.find(([s]) => s === id)![1] ? "prism" : "not"), "prismSort");
    }
    case "triPrism": {
      const b = ri(rng, 2, 6) * 2;
      const h = ri(rng, 2, 8);
      const L = ri(rng, 3, 10);
      return key(rng, (b * h * L) / 2, "triPrismQ", { b, h, L }, `½ × ${b} × ${h} × ${L}`, { suffix: "cm³", spread: 6 });
    }
    default: {
      const r = pick(rng, [1, 2, 5, 10]);
      const h = pick(rng, [2, 5, 10]);
      const answer = clean(3.14 * r * r * h);
      return key(rng, answer, "cylinderQ", { r, h }, `3.14 × ${r}² × ${h}`, { dot: true, places: 2, suffix: "cm³", spread: 5 });
    }
  }
}

function circle(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "pi": {
      const d = pick(rng, [2, 5, 10, 20, 50]);
      return key(rng, clean(3.14 * d), "piQ", { d }, `3.14 × ${d}`, { dot: true, places: 2, suffix: "cm", spread: 5 });
    }
    case "circumference": {
      const r = pick(rng, [1, 2, 3, 5, 10]);
      return rng() < 0.5 ? key(rng, clean(3.14 * 2 * r), "circQ", { n: r }, `2 × 3.14 × ${r}`, { dot: true, places: 2, suffix: "cm", spread: 5 }) : key(rng, clean(3.14 * 2 * r), "circQd", { d: 2 * r }, `3.14 × ${2 * r}`, { dot: true, places: 2, suffix: "cm", spread: 5 });
    }
    case "area": {
      const r = pick(rng, [1, 2, 3, 4, 5, 10]);
      return key(rng, clean(3.14 * r * r), "circAreaQ", { r }, `3.14 × ${r} × ${r}`, { dot: true, places: 2, suffix: "cm²", spread: 5 });
    }
    case "rVsD": {
      const d = pick(rng, [6, 8, 10, 12]);
      const r = d / 2;
      const answer = `3.14 × ${r * r}`;
      const wrong = distinct(answer, [`3.14 × ${d * 2}`, `3.14 × ${d * d}`, `3.14 × ${r * 2}`, `3.14 × ${r}`], 3, (k) => `3.14 × ${r * r + k}`);
      return pickAsk(rng, answer, wrong, "rVsDQ", { d });
    }
    case "compare": {
      const D = pick(rng, [12, 14, 16, 18]);
      const d = pick(rng, [6, 8, 10, 12]);
      const one = D * D;
      const two = 2 * d * d;
      const answer = one === two ? "§me.same" : one > two ? "§me.oneBigger" : "§me.twoBigger";
      return pickAsk(rng, answer, ["§me.oneBigger", "§me.twoBigger", "§me.same"].filter((x) => x !== answer), "circCompareQ", { D, d });
    }
    default: {
      const part = pick(rng, ["radius", "diameter", "circumference"]);
      return pickAsk(rng, `§me.p.${part}`, ["radius", "diameter", "circumference", "chord"].filter((x) => x !== part).slice(0, 3).map((x) => `§me.p.${x}`), "partsQ", { $d: `me.pd.${part}` });
    }
  }
}

function rate(rng: Rng, l: Level, kind: string): Ask {
  const t = ri(rng, 2, 6);
  const s = ri(rng, 3, byTier(l.tier, 12, 20, 60)) * (l.lv >= 6 ? 5 : 1);
  switch (kind) {
    case "speed": return key(rng, s, "speedQ", { d: s * t, t }, `${s * t} ÷ ${t}`, { suffix: "km/h", spread: 5 });
    case "distance": return key(rng, s * t, "distanceQ", { s, t }, `${s} × ${t}`, { suffix: "km", spread: 10 });
    case "time": return key(rng, t, "timeQ", { d: s * t, s }, `${s * t} ÷ ${s}`, { suffix: "h", spread: 2 });
    default: {
      const ask = pick(rng, ["speed", "distance", "time"]);
      const d = s * t;
      const answer = ask === "speed" ? `${d} ÷ ${t}` : ask === "distance" ? `${s} × ${t}` : `${d} ÷ ${s}`;
      const wrong = distinct(answer, [`${d} × ${t}`, `${s} ÷ ${t}`, `${d} + ${t}`, `${t} ÷ ${d}`], 3, (k) => `${d} − ${t + k}`);
      return pickAsk(rng, answer, wrong, `dst.${ask}`, ask === "distance" ? { s, t } : ask === "time" ? { d, s } : { d, t });
    }
  }
}

export function rollMetrovia(spec: MeaSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "jobdocks": return jobDocks(rng, l);
    case "wordwagons": return wordWagons(rng, l);
    case "gatesorter": return gateSorter(rng, l);
    case "startline": return startLine(rng, l);
    case "lengthladder": return lengthLadder(rng, l);
    case "cluelineup": return clueLineup(rng, l);
    case "willitfit": return willItFit(rng, l);
    case "helperstick": return helperStick(rng, l);
    case "cubecount": return cubeCount(rng, l);
    case "cubepath": return cubePath(rng, l);
    case "mindgap": return mindGap(rng, l);
    case "clipguess": return clipGuess(rng, l);
    case "bigunit": return bigUnit(rng, l);
    case "balancesay": return balanceSay(rng, l);
    case "mysteryparcel": return mysteryParcel(rng, l);
    case "cubebalance": return cubeBalance(rng, l);
    case "weighoff": return weighOff(rng, l);
    case "pourshow": return pourShow(rng, l);
    case "bottlestory": return bottleStory(rng, l);
    case "fibfact": return fibFact(rng, l);
    case "seesaw": return seesaw(rng, l);
    case "springpads": return springPads(rng, l);
    case "windy": return windyRoof(rng, l);
    case "tipjug": return tipJug(rng, l);
    case "cupmatch": return cupMatch(rng, l);
    case "fitmiddle": return fitMiddle(rng, l);
    case "parcelparade": return parcelParade(rng, l);
    case "sizetrain": return sizeTrain(rng, l);
    case "zoomtool": return zoomTool(rng, l);
    case "toolpairs": return toolPairs(rng, l);
    case "words": return words(rng, l, spec.kind);
    case "scale": return scale(rng, l, spec.kind);
    case "convert": return convert(rng, l, spec.kind);
    case "shape": return shape(rng, l, spec.kind);
    case "circle": return circle(rng, l, spec.kind);
    case "rate": return rate(rng, l, spec.kind);
  }
}

void fixed;

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollMetrovia);
