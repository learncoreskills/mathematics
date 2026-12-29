import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import {
  byTier,
  clean,
  keypadAsk,
  opts,
  pick,
  pickAsk,
  ri,
  sortRound,
  wrongNumbers,
  type Ask,
  type Level,
} from "./common.js";
import { jarGuess } from "./jarguess.js";
import { scoop } from "./scoop.js";
import { twinRockets } from "./twinrockets.js";
import { foldFlag } from "./foldflag.js";
import { fairTrucks } from "./fairtrucks.js";
import { doubleLanes } from "./doublelanes.js";
import { zoomFlash } from "./zoomflash.js";
import { pitPairs } from "./pitpairs.js";
import { diceJump } from "./dicejump.js";
import { tenRally } from "./tenrally.js";
import { tankFrames } from "./tankframes.js";
import { mirrorDomino } from "./mirrordomino.js";
import { undoDoubler } from "./undodoubler.js";
import { nearDetective } from "./neardetective.js";
import { doubleBays } from "./doublebays.js";
import { towerClimb } from "./towerclimb.js";
import { factGarage } from "./factgarage.js";
import { gridCruise } from "./gridcruise.js";
import { liftMove } from "./liftmove.js";
import { hopSplit } from "./hopsplit.js";
import { backHop } from "./backhop.js";
import { leaps } from "./leaps.js";
import { crateCrack } from "./cratecrack.js";
import { tensTwin } from "./tenstwin.js";
import { worldGameDefiner } from "./defineGame.js";

// Zoomia (mental fluency): a racing world of speed and streaks. One generator per family; the activity picks the
// family and its settings, the continent (grade) and tier set how big the numbers get.

export type FlSpec =
  | { world: "fl"; family: "jarguess" }
  | { world: "fl"; family: "scoop" }
  | { world: "fl"; family: "twinrockets" }
  | { world: "fl"; family: "foldflag" }
  | { world: "fl"; family: "fairtrucks" }
  | { world: "fl"; family: "doublelanes" }
  | { world: "fl"; family: "zoomflash" }
  | { world: "fl"; family: "pitpairs" }
  | { world: "fl"; family: "dicejump" }
  | { world: "fl"; family: "tenrally" }
  | { world: "fl"; family: "tankframes" }
  | { world: "fl"; family: "mirrordomino" }
  | { world: "fl"; family: "undodoubler" }
  | { world: "fl"; family: "neardetective" }
  | { world: "fl"; family: "doublebays" }
  | { world: "fl"; family: "towerclimb" }
  | { world: "fl"; family: "factgarage" }
  | { world: "fl"; family: "gridcruise" }
  | { world: "fl"; family: "liftmove" }
  | { world: "fl"; family: "hopsplit" }
  | { world: "fl"; family: "backhop" }
  | { world: "fl"; family: "leaps" }
  | { world: "fl"; family: "cratecrack" }
  | {
      world: "fl";
      family: "facts";
      kind:
        | "est"
        | "double"
        | "half"
        | "near"
        | "quick"
        | "bond"
        | "countOn"
        | "makeTen"
        | "thinkAdd"
        | "subTen";
    }
  | {
      world: "fl";
      family: "bridge";
      kind: "add" | "sub" | "step" | "hop" | "hop100" | "add100" | "sub100";
    }
  | {
      world: "fl";
      family: "tens";
      kind:
        | "pm10"
        | "pmTens"
        | "hundreds"
        | "derive"
        | "bond100"
        | "times10"
        | "timesTens"
        | "zeros"
        | "digit";
    }
  | { world: "fl"; family: "tenstwin" }
  | {
      world: "fl";
      family: "mental";
      kind:
        | "split"
        | "compensate"
        | "dh"
        | "splitMult"
        | "decimals"
        | "decPartners"
        | "deriveFact"
        | "unitFrac"
        | "pct"
        | "pctBuild"
        | "halveHalve"
        | "strategy"
        | "headOrPaper";
    }
  | {
      world: "fl";
      family: "estimate";
      kind:
        | "round10"
        | "roundHop"
        | "roundSort"
        | "midpoint"
        | "estSum"
        | "receipt"
        | "estProd"
        | "estQuot"
        | "exact"
        | "magnitude"
        | "tooBig"
        | "fermi"
        | "fermiChain";
    }
  | { world: "fl"; family: "check"; kind: "inverse" | "detective" | "threeWay" | "undo" }
  | {
      world: "fl";
      family: "recall";
      kind: "table" | "judge" | "families" | "square" | "squarePick" | "pow2" | "grains";
    };

const uniq = <T>(items: T[]): T[] => [...new Set(items)];
const text = (t: string) => ({ kind: "text", text: t });
const dotsPicture = (count: number, emoji: string) => ({ kind: "dots", count, emoji });

/** `count` distinct labels different from `correct`: candidates first, then fillers. */
function distinct(
  correct: string,
  candidates: string[],
  count: number,
  fill: (k: number) => string,
): string[] {
  const out: string[] = [];
  for (const c of candidates)
    if (c !== correct && !out.includes(c) && out.length < count) out.push(c);
  for (let k = 1; out.length < count && k < 400; k++) {
    const f = fill(k);
    if (f !== correct && !out.includes(f)) out.push(f);
  }
  return out;
}

/** A numeric pick: right answer among near misses. */
function numPick(
  rng: Rng,
  correct: number,
  near: number[],
  prompt: string,
  vars: Ask["vars"],
  picture?: unknown,
  min = 0,
  spread = 3,
): Ask {
  const wrong = wrongNumbers(rng, correct, near, 3, spread, (n) => n >= min && Number.isInteger(n));
  return pickAsk(rng, correct, wrong, prompt, vars, picture);
}

const key = (
  rng: Rng,
  answer: number,
  prompt: string,
  vars: Ask["vars"],
  expr: string,
  config: Parameters<typeof keypadAsk>[5] = {},
): Ask => keypadAsk(rng, answer, prompt, vars, expr, { maxLen: 7, ...config });

// ---------------------------------------------------------------- facts

function facts(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "est": {
      const emoji = pick(rng, ["🫘", "🍬", "⭐", "🐟"]);
      for (;;) {
        const n = ri(rng, 6, byTier(l.tier, 14, 20, 24));
        if ([8, 15, 25].includes(n)) continue;
        const ranges = [5, 10, 20, 30];
        const best = ranges.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
        return pickAsk(
          rng,
          best,
          ranges.filter((r) => r !== best),
          "estAbout",
          {},
          dotsPicture(n, emoji),
          (v) => `about ${v}`,
        );
      }
    }
    case "double": {
      const max = [5, 10, 20, 50, 50, 100, 100][l.lv]!;
      const a = ri(rng, 1, Math.max(3, Math.round(max * byTier(l.tier, 0.6, 0.85, 1))));
      return key(rng, a * 2, "doubleIt", { a }, `${a} + ${a}`, { spread: 3 });
    }
    case "half": {
      const max = [10, 20, 20, 50, 100, 100, 100][l.lv]!;
      const h = ri(rng, 1, Math.max(3, Math.round((max / 2) * byTier(l.tier, 0.6, 0.85, 1))));
      return key(rng, h, "half", { n: h * 2 }, `½ × ${h * 2}`, { spread: 3 });
    }
    case "near": {
      const hi = l.lv <= 1 ? 9 : 45;
      const a = ri(rng, 3, hi);
      const up = pick(rng, [1, 2]);
      const sum = `${a} + ${a + up}`;
      const correct = `${a} + ${a} + ${up}`;
      const wrong = distinct(
        correct,
        [
          `${a} + ${a} − ${up}`,
          `${a + up} + ${a + up} + ${up}`,
          `${a} + ${a} + ${up + 1}`,
          `${a + 1} + ${a + 1}`,
        ],
        3,
        (k) => `${a} + ${a} + ${up + k + 1}`,
      );
      return pickAsk(rng, correct, wrong, "nearDouble", { sum });
    }
    case "quick": {
      const max = l.lv === 0 ? byTier(l.tier, 5, 8, 10) : 20;
      const add = rng() < 0.6;
      const a = ri(rng, 1, max);
      const b = ri(rng, 0, add ? Math.max(1, max - a) : a);
      const answer = add ? a + b : a - b;
      return numPick(
        rng,
        answer,
        [answer + 1, answer - 1, answer + 2],
        "quickFact",
        {},
        text(`${a} ${add ? "+" : "−"} ${b}`),
        0,
        2,
      );
    }
    case "bond": {
      const total = l.lv <= 1 ? 10 : pick(rng, [10, 20]);
      const a = ri(rng, 0, total);
      return key(rng, total - a, "bondMissing", { total }, `${a} + ? = ${total}`, { spread: 3 });
    }
    case "countOn": {
      const a = ri(rng, 6, 15);
      const b = ri(rng, 2, 6);
      const down = rng() < 0.3;
      const answer = down ? a - b : a + b;
      const lo = Math.max(0, Math.min(a, answer) - 1);
      const ticks = Array.from({ length: b + 4 }, (_, i) => lo + i).filter((v) => v >= 0);
      return {
        game: "hop",
        payload: {
          ticks: ticks.map((v) => ({ id: String(v), label: String(v) })),
          start: ticks.indexOf(a),
        },
        correctId: String(answer),
        options: opts(ticks.map(String)),
        prompt: down ? "countBack" : "countOn",
        vars: { a, b },
      };
    }
    case "makeTen": {
      const a = ri(rng, 6, 9);
      const b = ri(rng, 11 - a, 9);
      const need = 10 - a;
      const correct = `${a} + ${need} + ${b - need}`;
      const wrong = distinct(
        correct,
        [
          `${a} + ${need + 1} + ${b - need - 1}`,
          `${a} + ${b} + ${need}`,
          `${a} + ${need - 1} + ${b - need + 1}`,
          `${a} + ${need + 2} + ${b - need - 2}`,
        ],
        3,
        (k) => `${a} + ${need + k + 2} + ${b}`,
      );
      return pickAsk(rng, correct, wrong, "makeTen", { a, b });
    }
    case "thinkAdd": {
      const total = ri(rng, 11, 18);
      const b = ri(rng, 3, 9);
      return key(rng, total - b, "thinkAdd", { total, b }, `${b} + ? = ${total}`, { spread: 3 });
    }
    default: {
      // subTen: subtract through ten
      const a = ri(rng, 12, 17);
      const b = ri(rng, a - 9, 9);
      const first = a - 10;
      const correct = `${a} − ${first} − ${b - first}`;
      const wrong = distinct(
        correct,
        [
          `${a} − ${first + 1} − ${b - first - 1}`,
          `${a} − ${b} − ${first}`,
          `${a} − ${first} − ${b - first + 1}`,
          `${a} + ${first} − ${b - first}`,
        ],
        3,
        (k) => `${a} − ${first + k + 1} − ${b}`,
      );
      return pickAsk(rng, correct, wrong, "subTen", { a, b });
    }
  }
}

// ---------------------------------------------------------------- bridging a ten or a hundred

function bridge(rng: Rng, l: Level, kind: string): Ask {
  const unit = kind.endsWith("100") || kind === "hop100" ? 100 : 10;
  const add =
    kind === "add" || kind === "add100"
      ? true
      : kind === "sub" || kind === "sub100"
        ? false
        : rng() < 0.6;
  const d = ri(rng, 1, 8);
  const r = ri(rng, 1, Math.min(5, 9 - d));
  const t = unit === 100 ? ri(rng, 2, 9) * 100 : ri(rng, 2, byTier(l.tier, 5, 8, 9)) * 10;
  const a = add ? t - d : t + d;
  const step = d + r;
  const answer = add ? t + r : t - r;
  const stop = t;
  const sym = add ? "+" : "−";
  if (kind === "step") {
    return numPick(
      rng,
      stop,
      [stop + unit, stop - unit, stop + 1, stop - 1],
      "bridgeStop",
      { expr: `${a} ${sym} ${step}` },
      undefined,
      0,
      unit,
    );
  }
  if (kind === "hop" || kind === "hop100") {
    const ticks = Array.from({ length: 11 }, (_, i) => answer - 5 + i).filter((v) => v >= 0);
    return {
      game: "hop",
      payload: { ticks: ticks.map((v) => ({ id: String(v), label: String(v) })), start: 0 },
      correctId: String(answer),
      options: opts(uniq([answer, answer + 1, answer - 1, answer + 10].map(String))),
      prompt: "bridgeHop",
      vars: { expr: `${a} ${sym} ${step}` },
    };
  }
  return key(rng, answer, "bridgeKey", { expr: `${a} ${sym} ${step}` }, `${a} ${sym} ${step}`, {
    spread: unit === 100 ? 4 : 3,
  });
}

// ---------------------------------------------------------------- tens, hundreds and powers of ten

const pow10 = (n: number): number => 10 ** n;

function tens(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "pm10": {
      const n = ri(rng, 11, byTier(l.tier, 89, 99, 989));
      const more = rng() < 0.5;
      const answer = more ? n + 10 : n - 10;
      return numPick(
        rng,
        answer,
        [answer + 1, answer - 1, more ? n - 10 : n + 10, more ? n + 1 : n - 1],
        more ? "tenMoreOf" : "tenLessOf",
        { n },
        undefined,
        0,
        3,
      );
    }
    case "pmTens": {
      const a = ri(rng, 1, 9) * 10 + (rng() < 0.5 ? ri(rng, 1, 9) : 0);
      const b = ri(rng, 1, 9) * 10;
      const add = rng() < 0.5 || a < b;
      return key(rng, add ? a + b : a - b, "tensKey", {}, `${a} ${add ? "+" : "−"} ${b}`, {
        spread: 10,
      });
    }
    case "hundreds": {
      const n = ri(rng, 101, 899);
      const part = pick(rng, [
        pick(rng, [100, 200, 300, 400]),
        pick(rng, [10, 20, 30, 40]),
        ri(rng, 2, 8),
      ]);
      const add = rng() < 0.6 || n - part < 0;
      return key(rng, add ? n + part : n - part, "tensKey", {}, `${n} ${add ? "+" : "−"} ${part}`, {
        spread: part >= 100 ? 100 : part >= 10 ? 10 : 2,
      });
    }
    case "derive": {
      const total = ri(rng, 4, 10);
      const a = ri(rng, 1, total - 1);
      const sub = rng() < 0.3;
      if (sub)
        return key(
          rng,
          (total - a) * 10,
          "deriveFact",
          { fact: `${total} − ${a} = ${total - a}` },
          `${total * 10} − ${a * 10} = ?`,
          { spread: 10 },
        );
      return key(
        rng,
        total * 10,
        "deriveFact",
        { fact: `${a} + ${total - a} = ${total}` },
        `${a * 10} + ${(total - a) * 10} = ?`,
        { spread: 10 },
      );
    }
    case "bond100": {
      const a = ri(rng, 1, 9) * 10 + (l.lv >= 3 && l.tier >= 2 ? ri(rng, 0, 9) : 0);
      return key(rng, 100 - a, "bondMissing", { total: 100 }, `${a} + ? = 100`, { spread: 10 });
    }
    case "times10": {
      const p = pick(rng, [10, 100, 1000]);
      const divide = l.lv >= 4 && rng() < 0.5;
      if (divide) {
        const n = ri(rng, 2, 99);
        return key(rng, n, "times10Div", { n: n * p, p }, `${n * p} ÷ ${p}`, { spread: 10 });
      }
      const n = ri(rng, 2, byTier(l.tier, 99, 99, 999));
      return key(rng, n * p, "times10Mul", { n, p }, `${n} × ${p}`, { spread: p });
    }
    case "timesTens": {
      const i = l.lv <= 3 ? 1 : ri(rng, 1, 2);
      const j = l.lv <= 3 ? 0 : l.lv === 4 ? 1 : ri(rng, 1, 2);
      const a = ri(rng, 2, 9);
      const b = ri(rng, 2, 9);
      if (l.lv >= 4 && rng() < 0.4)
        return key(
          rng,
          b * pow10(j),
          "divTens",
          { n: a * b * pow10(i + j), d: a * pow10(i) },
          `${a * b * pow10(i + j)} ÷ ${a * pow10(i)}`,
          { spread: 10 },
        );
      if (l.lv <= 3) return key(rng, a * b * 10, "mulTens", {}, `${a} × ${b * 10}`, { spread: 20 });
      return key(rng, a * b * pow10(i + j), "mulTens", {}, `${a * pow10(i)} × ${b * pow10(j)}`, {
        spread: 100,
      });
    }
    case "zeros": {
      const a = ri(rng, 1, 9) * pick(rng, [10, 10, 100]);
      const b = ri(rng, 1, 9) * pick(rng, [10, 100]);
      const prod = a * b;
      const zeros = String(prod).length - String(prod).replace(/0+$/, "").length;
      return numPick(
        rng,
        zeros,
        [zeros + 1, zeros - 1, zeros + 2],
        "zeroCount",
        { a, b },
        undefined,
        0,
        2,
      );
    }
    default: {
      // digit: which digit changes?
      const n = ri(rng, 111, 887);
      const step = pick(rng, [1, 10, 100]);
      const digits = String(n).split("").map(Number);
      const idx = step === 1 ? 2 : step === 10 ? 1 : 0;
      if (digits[idx]! > 8) digits[idx] = 4;
      const num = digits.join("");
      const places = ["hundreds", "tens", "ones"];
      return pickAsk(
        rng,
        `§fl.${places[idx]}`,
        places.filter((p) => p !== places[idx]).map((p) => `§fl.${p}`),
        "digitChanges",
        { n: num, step },
      );
    }
  }
}

// ---------------------------------------------------------------- mental strategies

const STRATEGIES = ["partition", "compensate", "doubleHalve", "tensFact", "bridge"];
const STRAT_EXPR: Record<string, () => string> = {
  partition: () => "47 + 36",
  compensate: () => "346 + 99",
  doubleHalve: () => "16 × 25",
  tensFact: () => "30 × 40",
  bridge: () => "47 + 8",
};

function mental(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "split": {
      const a = ri(rng, 21, byTier(l.tier, 49, 69, 89));
      const b = ri(rng, 12, byTier(l.tier, 39, 49, 69));
      const add = rng() < 0.6 || a <= b;
      return key(rng, add ? a + b : a - b, "twoDigit", {}, `${a} ${add ? "+" : "−"} ${b}`, {
        spread: 10,
      });
    }
    case "compensate": {
      const near = pick(rng, [9, 99, 8, 98, 11, 101, 19]);
      const big = l.lv <= 2 ? ri(rng, 20, 80) : ri(rng, 120, 780);
      const add = rng() < 0.6;
      const b = l.lv <= 2 ? pick(rng, [9, 8, 19]) : near;
      const base = add ? big : big + b + 5;
      return key(
        rng,
        add ? base + b : base - b,
        "compensate",
        {},
        `${base} ${add ? "+" : "−"} ${b}`,
        { spread: 10 },
      );
    }
    case "dh": {
      const [a, b] = pick(rng, [
        [16, 25],
        [18, 5],
        [14, 50],
        [12, 25],
        [24, 25],
        [32, 5],
        [22, 5],
        [28, 25],
        [36, 25],
        [44, 5],
        [26, 50],
      ]) as [number, number];
      return key(rng, a * b, "doubleHalve", { a, b }, `${a} × ${b}`, { spread: 20 });
    }
    case "splitMult": {
      const a = ri(rng, 13, byTier(l.tier, 49, 69, 98));
      const b = ri(rng, 3, 9);
      return key(rng, a * b, "splitMult", { a, b }, `${a} × ${b}`, { spread: 10 });
    }
    case "decimals": {
      const type = pick(rng, ["add", "add", "mul"]);
      if (type === "add") {
        const a = ri(rng, 1, 9) / 10;
        const b = ri(rng, 1, 9) / 10;
        return key(rng, clean(a + b), "decMental", {}, `${a} + ${b}`, {
          dot: true,
          places: 1,
          spread: 3,
        });
      }
      const a = pick(rng, [0.5, 1.5, 2.5, 0.25, 3.5, 1.2]);
      const b = pick(
        rng,
        a === 0.25 || a === 0.5 || a === 1.5 || a === 2.5 || a === 3.5 ? [2, 4, 6, 8] : [5, 10],
      );
      const answer = clean(a * b);
      return key(rng, answer, "decMental", {}, `${a} × ${b}`, {
        dot: true,
        places: Number.isInteger(answer) ? 0 : 2,
        spread: 3,
      });
    }
    case "decPartners": {
      const total = pick(rng, [1, 1, 1, 2, 10]);
      const a = clean(ri(rng, 1, 9) / 10);
      return key(rng, clean(total - a), "decPartner", { total }, `${a} + ? = ${total}`, {
        dot: true,
        places: 1,
        spread: 3,
      });
    }
    case "deriveFact": {
      if (rng() < 0.3) {
        const den = pick(rng, [8, 10, 5]);
        const whole = den * ri(rng, 2, 6);
        const n = ri(rng, 2, den - 1);
        return key(
          rng,
          (whole / den) * n,
          "deriveFrac",
          { den, whole, one: whole / den, n },
          `${n}/${den} of ${whole}`,
          { spread: 4 },
        );
      }
      const a = ri(rng, 2, 9);
      const b = ri(rng, 2, 9);
      return key(rng, clean((a * b) / 10), "deriveDec", { a, b, p: a * b }, `${a} × ${b / 10}`, {
        dot: true,
        places: 1,
        spread: 3,
      });
    }
    case "unitFrac": {
      const den = pick(rng, [3, 4, 5, 6, 8, 10]);
      const n = ri(rng, 2, den - 1);
      const unit = ri(rng, 2, 9);
      return key(
        rng,
        unit * n,
        "unitFrac",
        { n, den, whole: unit * den },
        `${n}/${den} × ${unit * den}`,
        { spread: unit },
      );
    }
    case "pct": {
      const p = pick(rng, [50, 10, 1, 25, 75]);
      const base = pick(rng, p === 1 ? [200, 300, 360, 500] : [40, 60, 80, 120, 200, 360]);
      const answer = clean((p * base) / 100);
      return key(rng, answer, "pctMental", { p, n: base }, `${p}% × ${base}`, {
        dot: true,
        places: Number.isInteger(answer) ? 0 : 1,
        spread: 5,
      });
    }
    case "pctBuild": {
      const p = pick(rng, [15, 35, 45, 20, 30, 25, 60, 5]);
      const base = pick(rng, [40, 60, 80, 120, 200]);
      return key(rng, (p * base) / 100, "pctMental", { p, n: base }, `${p}% × ${base}`, {
        spread: 5,
      });
    }
    case "halveHalve": {
      const base = pick(rng, [20, 40, 60, 80, 120, 200]);
      return key(rng, base / 4, "quarterOf", { n: base }, `½ of ½ of ${base}`, { spread: 5 });
    }
    case "strategy": {
      const best = pick(rng, STRATEGIES);
      const expr = STRAT_EXPR[best]!();
      return pickAsk(
        rng,
        `§fl.s.${best}`,
        STRATEGIES.filter((s) => s !== best)
          .slice(0, 3)
          .map((s) => `§fl.s.${s}`),
        "strategyPick",
        { expr },
      );
    }
    default: {
      // headOrPaper
      const head = shuffle(rng, [
        "50 + 30",
        "300 × 4",
        "99 + 46",
        "25 × 8",
        "80 − 35",
        "600 ÷ 3",
        "250 + 250",
        "40 × 5",
      ]).slice(0, 2);
      const paper = shuffle(rng, [
        "3847 + 2968",
        "47 × 63",
        "5002 − 3879",
        "0.37 × 0.84",
        "812 ÷ 7",
        "6309 − 2748",
      ]).slice(0, 2);
      const items = shuffle(rng, [...head, ...paper]).map((s) => ({ id: s, label: s }));
      return sortRound(
        items,
        [
          { id: "head", label: "§fl.inHead", icon: "🧠" },
          { id: "paper", label: "§fl.onPaper", icon: "📝" },
        ],
        (id) => (head.includes(id) ? "head" : "paper"),
        "headOrPaper",
      );
    }
  }
}

// ---------------------------------------------------------------- rounding and estimating

const oneSf = (n: number): number => {
  const p = 10 ** (String(Math.round(n)).length - 1);
  return Math.round(n / p) * p;
};
const roundTo = (n: number, unit: number): number => Math.round(n / unit) * unit;
const unitFor = (l: Level): number => (l.lv <= 2 ? 10 : l.lv <= 4 ? 100 : 10);

const FERMI: { id: string; answer: number }[] = [
  { id: "secDay", answer: 90000 },
  { id: "minWeek", answer: 10000 },
  { id: "beatHour", answer: 4000 },
  { id: "daysFifty", answer: 20000 },
  { id: "hoursYear", answer: 9000 },
  { id: "daysThirty", answer: 10000 },
  { id: "secHour", answer: 4000 },
  { id: "hairs", answer: 100000 },
];

function estimate(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "round10":
    case "roundHop": {
      const n = ri(rng, 11, 98);
      const answer = roundTo(n, 10);
      if (kind === "roundHop") {
        const lowT = Math.floor(n / 10) * 10;
        const ticks = [lowT - 10, lowT, lowT + 10, lowT + 20].filter((v) => v >= 0);
        return {
          game: "hop",
          payload: {
            ticks: ticks.map((v) => ({ id: String(v), label: String(v) })),
            start: ticks.indexOf(lowT),
          },
          correctId: String(answer),
          options: opts(ticks.map(String)),
          prompt: "roundHop",
          vars: { n },
        };
      }
      return numPick(
        rng,
        answer,
        [answer + 10, answer - 10, n],
        "roundTen",
        { n },
        undefined,
        0,
        10,
      );
    }
    case "roundSort": {
      const nums = new Set<number>();
      while (nums.size < byTier(l.tier, 4, 5, 6)) {
        const v = ri(rng, 11, 98);
        if (v % 10 !== 0) nums.add(v);
      }
      const items = [...nums].map((v) => ({ id: String(v), label: String(v) }));
      return sortRound(
        items,
        [
          { id: "down", label: "§fl.roundsDown", icon: "⬇️" },
          { id: "up", label: "§fl.roundsUp", icon: "⬆️" },
        ],
        (id) => (Number(id) % 10 < 5 ? "down" : "up"),
        "roundTenSort",
      );
    }
    case "midpoint": {
      const t = ri(rng, 1, 9) * 10;
      const n = t + 5;
      return numPick(rng, t + 10, [t, n, t + 20], "midRule", { n }, undefined, 0, 10);
    }
    case "estSum":
    case "receipt": {
      const unit = kind === "receipt" ? 1 : unitFor(l);
      const money = kind === "receipt";
      const range = money ? [1, 9] : unit === 100 ? [120, 960] : [12, 98];
      const a = money ? ri(rng, 20, 99) / 10 : ri(rng, range[0]!, range[1]!);
      const b = money ? ri(rng, 20, 99) / 10 : ri(rng, range[0]!, range[1]!);
      const sub = !money && rng() < 0.3 && a > b;
      const ra = roundTo(a, unit);
      const rb = roundTo(b, unit);
      const answer = sub ? ra - rb : ra + rb;
      if (answer <= 0) return estimate(rng, l, kind);
      const sh = (v: number): string => (money ? `$${v.toFixed(2)}` : String(v));
      const labelOf = (v: number): string => (money ? `$${v}` : String(v));
      const wrong = distinct(
        labelOf(answer),
        [answer + unit, answer - unit, answer + 2 * unit, answer * 10].map(labelOf),
        3,
        (k) => labelOf(answer + (k + 2) * unit),
      );
      return pickAsk(rng, labelOf(answer), wrong, money ? "receiptAbout" : "estSum", {
        expr: `${sh(a)} ${sub ? "−" : "+"} ${sh(b)}`,
        unit: money ? 1 : unit,
      });
    }
    case "estProd": {
      const a = ri(rng, 12, byTier(l.tier, 49, 69, 98));
      const b = ri(rng, 3, 9);
      const ra = l.lv >= 4 ? roundTo(a, 10) : roundTo(a, 10);
      const answer = ra * b;
      return numPick(
        rng,
        answer,
        [answer + 10 * b, answer - 10 * b, answer * 10, Math.round(answer / 10)],
        "estProd",
        { a, b },
        undefined,
        1,
        3 * b,
      );
    }
    case "estQuot": {
      const d = ri(rng, 2, 9);
      const q = ri(rng, 2, 9) * 10;
      const a = d * q + (rng() < 0.5 ? 1 : -1) * ri(rng, 1, Math.min(3, d - 1));
      const compatible = d * q;
      return numPick(
        rng,
        q,
        [q + 10, q - 10, q * 10, Math.round(q / 10)],
        "estQuot",
        { a, d, near: compatible },
        undefined,
        1,
        10,
      );
    }
    case "exact": {
      const a = ri(rng, 21, 89);
      const b = ri(rng, 21, 89);
      return key(
        rng,
        a + b,
        "exactAfter",
        { a, b, est: roundTo(a, 10) + roundTo(b, 10) },
        `${a} + ${b}`,
        { spread: 10 },
      );
    }
    case "magnitude": {
      const a = ri(rng, 12, 98);
      const b = ri(rng, 12, 98);
      const answer = oneSf(a) * oneSf(b);
      const wrong = distinct(
        String(answer),
        [String(answer * 10), String(answer / 10), String(answer * 100), String(answer / 100)],
        3,
        (k) => String(answer * (k + 2)),
      );
      return pickAsk(rng, String(answer), wrong, "magnitude", { a, b }, undefined);
    }
    case "tooBig": {
      const a = ri(rng, 12, 99) / 10;
      const b = ri(rng, 12, 98);
      const exact = clean(a * b);
      const mode = pick(rng, ["right", "big", "small"]);
      const shown =
        mode === "right" ? exact : mode === "big" ? clean(exact * 10) : clean(exact / 10);
      const ans =
        mode === "right" ? "§fl.reasonable" : mode === "big" ? "§fl.tenTooBig" : "§fl.tenTooSmall";
      return pickAsk(
        rng,
        ans,
        ["§fl.reasonable", "§fl.tenTooBig", "§fl.tenTooSmall"].filter((x) => x !== ans),
        "tooBig",
        { a, b, shown },
      );
    }
    case "fermi": {
      const f = pick(rng, FERMI);
      const wrong = distinct(
        String(f.answer),
        [
          String(f.answer * 10),
          String(f.answer / 10),
          String(f.answer * 100),
          String(f.answer / 100),
        ],
        3,
        (k) => String(f.answer * (k + 2)),
      );
      return pickAsk(rng, String(f.answer), wrong, `fermi.${f.id}`, {});
    }
    default: {
      // fermiChain: multiply 1 s.f. stages
      const n = byTier(l.tier, 2, 3, 3);
      const factors = Array.from({ length: n }, () => ri(rng, 2, 9) * pick(rng, [1, 10]));
      const total = factors.reduce((a, b) => a * b, 1);
      return key(
        rng,
        total,
        "fermiChain",
        { list: factors.join(" × ") },
        `${factors.join(" × ")}`,
        { spread: Math.max(10, total / 10), maxLen: 8 },
      );
    }
  }
}

// ---------------------------------------------------------------- checking

const NAMES = ["Ana", "Ben", "Cy"];

function check(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "inverse": {
      const mult = l.lv >= 3 && rng() < 0.4;
      if (mult) {
        const a = ri(rng, 3, 9);
        const b = ri(rng, 3, 9);
        const c = a * b;
        const answer = `${c} ÷ ${b}`;
        return pickAsk(rng, answer, [`${c} × ${b}`, `${c} − ${b}`, `${b} ÷ ${c}`], "inverseCheck", {
          eq: `${a} × ${b} = ${c}`,
        });
      }
      const a = ri(rng, 53, 88);
      const b = ri(rng, 19, 47);
      const c = a + b;
      return pickAsk(
        rng,
        `${c} − ${b}`,
        [`${c} + ${b}`, `${a} − ${b}`, `${c} + ${a}`],
        "inverseCheck",
        { eq: `${a} + ${b} = ${c}` },
      );
    }
    case "detective": {
      const a = ri(rng, 23, 68);
      const b = ri(rng, 23, 68);
      const right = rng() < 0.4;
      const shown = right ? a + b : a + b + pick(rng, [30, -30, 40, -40, 100]);
      const est = roundTo(a, 10) + roundTo(b, 10);
      return pickAsk(
        rng,
        right ? "§fl.canBeRight" : "§fl.cannotBeRight",
        [right ? "§fl.cannotBeRight" : "§fl.canBeRight"],
        "detective",
        { a, b, shown, est },
      );
    }
    case "threeWay": {
      const a = ri(rng, 12, 49);
      const b = ri(rng, 12, 49);
      const c = a * b;
      const wrongs = shuffle(rng, [c * 10, Math.round(c / 10), c + 10, c - 10, c + 100])
        .filter((v) => v !== c && v > 0)
        .slice(0, 2);
      const who = shuffle(rng, NAMES);
      const claims = shuffle(rng, [c, ...wrongs]);
      const correct = who[claims.indexOf(c)]!;
      return pickAsk(
        rng,
        correct,
        NAMES.filter((n) => n !== correct),
        "threeWay",
        { a, b, claims: claims.map((v, i) => `${who[i]}: ${v}`).join("   ") },
      );
    }
    default: {
      // undo
      const a = ri(rng, 23, 68);
      const b = ri(rng, 19, 47);
      return key(rng, a, "undo", { a, b, c: a + b }, `${a + b} − ${b}`, { spread: 10 });
    }
  }
}

// ---------------------------------------------------------------- recall

function recall(rng: Rng, l: Level, kind: string): Ask {
  const top = l.lv <= 3 ? 10 : 12;
  switch (kind) {
    case "table": {
      const a = ri(rng, 2, top);
      const b = ri(rng, 2, top);
      if (l.lv >= 3 && rng() < 0.4)
        return key(rng, b, "divFact", { p: a * b, a }, `${a * b} ÷ ${a}`, { spread: 3 });
      return key(rng, a * b, "mulFact", { a, b }, `${a} × ${b}`, { spread: 6 });
    }
    case "judge": {
      const a = ri(rng, 3, top);
      const b = ri(rng, 3, top);
      const right = rng() < 0.5;
      const shown = right
        ? a * b
        : a * b +
          pick(
            rng,
            [a, -a, b, -b, 2, -2].filter((d) => a * b + d > 0),
          );
      return pickAsk(
        rng,
        right ? "§fl.true" : "§fl.false",
        [right ? "§fl.false" : "§fl.true"],
        "judgeFact",
        {},
        text(`${a} × ${b} = ${shown}`),
      );
    }
    case "families": {
      const a = ri(rng, 3, top);
      const b = ri(rng, 3, top);
      if (a === b) return recall(rng, l, kind);
      const c = a * b;
      const correct = pick(rng, [`${c} ÷ ${a} = ${b}`, `${c} ÷ ${b} = ${a}`, `${b} × ${a} = ${c}`]);
      const wrong = distinct(
        correct,
        [
          `${c} ÷ ${a + 1} = ${b}`,
          `${a} + ${b} = ${a + b}`,
          `${c} − ${a} = ${c - a}`,
          `${a + 1} × ${b} = ${(a + 1) * b}`,
        ],
        3,
        (k) => `${c} ÷ ${a + k + 1} = ${b}`,
      );
      return pickAsk(rng, correct, wrong, "familyPick", { fact: `${a} × ${b} = ${c}` });
    }
    case "square": {
      if (l.tier >= 3 && l.lv >= 6 && rng() < 0.4) {
        const n = ri(rng, 2, 5);
        return key(rng, n ** 3, "cubeOf", { n }, `${n}³`, { spread: 10 });
      }
      const n = ri(rng, 2, byTier(l.tier, 10, 12, 15));
      return key(rng, n * n, "squareOf", { n }, `${n}²`, { spread: 10 });
    }
    case "squarePick": {
      const n = ri(rng, 3, 15);
      return numPick(
        rng,
        n * n,
        [n * 2, n * n + n, (n + 1) * (n + 1), n * n - n],
        "squareOf",
        { n },
        undefined,
        1,
        12,
      );
    }
    case "pow2": {
      const k = ri(rng, 3, byTier(l.tier, 8, 10, 10));
      return key(rng, 2 ** k, "pow2", { k }, `2^${k}`, { spread: 2 ** (k - 1) / 2 + 1 });
    }
    default: {
      // grains on a chessboard: doubling each square
      const k = ri(rng, 4, byTier(l.tier, 8, 10, 12));
      return key(rng, 2 ** (k - 1), "grains", { k }, `1, 2, 4, 8 ...`, {
        spread: 2 ** (k - 1) / 4 + 1,
      });
    }
  }
}

export function rollZoomia(spec: FlSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "jarguess":
      return jarGuess(rng, l);
    case "scoop":
      return scoop(rng, l);
    case "twinrockets":
      return twinRockets(rng, l);
    case "foldflag":
      return foldFlag(rng, l);
    case "fairtrucks":
      return fairTrucks(rng, l);
    case "doublelanes":
      return doubleLanes(rng, l);
    case "zoomflash":
      return zoomFlash(rng, l);
    case "pitpairs":
      return pitPairs(rng, l);
    case "dicejump":
      return diceJump(rng, l);
    case "tenrally":
      return tenRally(rng, l);
    case "mirrordomino":
      return mirrorDomino(rng, l);
    case "undodoubler":
      return undoDoubler(rng, l);
    case "neardetective":
      return nearDetective(rng, l);
    case "doublebays":
      return doubleBays(rng, l);
    case "towerclimb":
      return towerClimb(rng, l);
    case "tenstwin":
      return tensTwin(rng, l);
    case "factgarage":
      return factGarage(rng, l);
    case "gridcruise":
      return gridCruise(rng, l);
    case "liftmove":
      return liftMove(rng, l);
    case "hopsplit":
      return hopSplit(rng, l);
    case "backhop":
      return backHop(rng, l);
    case "leaps":
      return leaps(rng, l);
    case "cratecrack":
      return crateCrack(rng, l);
    case "tankframes":
      return tankFrames(rng, l);
    case "facts":
      return facts(rng, l, spec.kind);
    case "bridge":
      return bridge(rng, l, spec.kind);
    case "tens":
      return tens(rng, l, spec.kind);
    case "mental":
      return mental(rng, l, spec.kind);
    case "estimate":
      return estimate(rng, l, spec.kind);
    case "check":
      return check(rng, l, spec.kind);
    case "recall":
      return recall(rng, l, spec.kind);
  }
}

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollZoomia);
