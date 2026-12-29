import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { beadString } from "./beads.js";
import { echoBeat } from "./echo.js";
import { growTiles } from "./growtiles.js";
import { tileOrder } from "./tileorder.js";
import { footprintTrail } from "./prints.js";
import { stepDial } from "./stepdial.js";
import { depotTrain } from "./depottrain.js";
import { tunnelWagon } from "./tunnelwagon.js";
import { frogPond } from "./frogPond.js";
import { batCave } from "./batCave.js";
import { keyChest } from "./keychest.js";
import { fibFinder } from "./fib.js";
import { harbourBridges } from "./bridges.js";
import { harbourScale } from "./harbourscale.js";
import { tipCall } from "./tipcall.js";
import { stageLights } from "./lights.js";
import { mendBeat } from "./mend.js";
import { rewindTape } from "./rewind.js";
import { spliceTune } from "./splice.js";
import { mendTrain } from "./train.js";
import { paradeMarch } from "./parade.js";
import { giftSong } from "./gift.js";
import { flagStamp } from "./stamp.js";
import { twinShow } from "./dub.js";
import { lanternConcert } from "./lantern.js";
import { byTier,catchRound, keypadAsk, opts, pick, pickAsk, ri, sortRound, tagWrong, type Ask, type Level } from "./common.js";
import { worldGameDefiner } from "./defineGame.js";

// Patternia (patterns and algebra): a land of music, machines and balance. One generator per family; the activity
// picks the family and its settings, the continent (grade) and tier set how hard the numbers get.

export type AlgSpec =
  | { world: "alg"; family: "beads" }
  | { world: "alg"; family: "echo" }
  | { world: "alg"; family: "growtiles" }
  | { world: "alg"; family: "tileorder" }
  | { world: "alg"; family: "prints" }
  | { world: "alg"; family: "stepdial" }
  | { world: "alg"; family: "depottrain" }
  | { world: "alg"; family: "tunnelwagon" }
  | { world: "alg"; family: "frogpond" }
  | { world: "alg"; family: "fib" }
  | { world: "alg"; family: "batcave" }
  | { world: "alg"; family: "keychest" }
  | { world: "alg"; family: "harbour" }
  | { world: "alg"; family: "bridges" }
  | { world: "alg"; family: "tipcall" }
  | { world: "alg"; family: "lights" }
  | { world: "alg"; family: "mend" }
  | { world: "alg"; family: "splice" }
  | { world: "alg"; family: "rewind" }
  | { world: "alg"; family: "parade" }
  | { world: "alg"; family: "gift" }
  | { world: "alg"; family: "stamp" }
  | { world: "alg"; family: "dub" }
  | { world: "alg"; family: "lantern" }
  | { world: "alg"; family: "pattern"; kind: "next" | "gap" | "fix" | "unit" | "make" | "translate" | "train" }
  // `variant` gives activities that share a kind their own task (F-2026-12-16-1005): tf "sameAs" | "compute", missAdd "equalsFirst", missSub "start" | "taken".
  | { world: "alg"; family: "equal"; kind: "tf" | "balance" | "sorter" | "missAdd" | "missSub" | "missMul" | "missDiv" | "missMix" | "compare"; variant?: "sameAs" | "compute" | "equalsFirst" | "start" | "taken" }
  | { world: "alg"; family: "seq"; kind: "next" | "fill" | "broken" | "rule" | "sentence" | "feature" | "grow" | "posRule" | "far" | "twin" | "link"; variant?: "far" }
  | { world: "alg"; family: "machine"; kind: "out" | "rule" | "two" | "reverse" | "build" | "table" }
  | { world: "alg"; family: "algebra"; kind: "box1" | "box2" | "letter" | "formula" | "negSub" | "bracket" | "eq1" | "eq2" | "checkX" | "pairs" | "like" | "collect" | "slipCollect" | "expand" | "slipExpand" | "story" | "think" };

const uniq = <T>(items: T[]): T[] => [...new Set(items)];
const text = (t: string) => ({ kind: "text", text: t });
const row = (items: string[]) => ({ kind: "row", items });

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

const key = (rng: Rng, answer: number, prompt: string, vars: Ask["vars"], expr: string, config: Parameters<typeof keypadAsk>[5] = {}): Ask => keypadAsk(rng, answer, prompt, vars, expr, { maxLen: 7, ...config });

// ---------------------------------------------------------------- repeating patterns (pictures)

// Every set differs by shape, never by hue alone (red/green colour-blind children).
export const PATTERN_SETS = [["🔴", "🔷", "🌸"], ["🔺", "⬛", "⭐"], ["🍎", "🍌", "🍇"], ["🐶", "🐱", "🐭"], ["👏", "🦶", "🥁"], ["🌞", "🌙", "🌈"]];
const SETS = PATTERN_SETS;
const SHAPES: Record<string, string> = { AB: "AB", ABB: "ABB", ABC: "ABC", AAB: "AAB" };

function unitOf(rng: Rng, l: Level): { shape: string; set: string[]; unit: string[] } {
  const shape = pick(rng, l.lv === 0 && l.tier <= 1 ? ["AB"] : l.lv === 0 ? ["AB", "ABB", "ABC"] : ["AB", "ABB", "ABC", "AAB"]);
  const set = shuffle(rng, pick(rng, SETS));
  const letters: Record<string, string> = { A: set[0]!, B: set[1]!, C: set[2]! };
  return { shape, set, unit: shape.split("").map((c) => letters[c]!) };
}

function pattern(rng: Rng, l: Level, kind: string): Ask {
  if (kind === "train") return mendTrain(rng, l);
  const { shape, set, unit } = unitOf(rng, l);
  const len = unit.length;
  const reps = byTier(l.tier, 2, 2, 3);
  const full = Array.from({ length: len * (reps + 1) }, (_, i) => unit[i % len]!);
  const outsider = (_set: string[], used: string[]): string => SETS.flat().find((x) => !used.includes(x) && !set.includes(x)) ?? "🎈";
  switch (kind) {
    case "next": {
      const extra = ri(rng, 0, len - 1);
      const shown = full.slice(0, len * reps + extra);
      const answer = unit[extra % len]!;
      const options = uniq([...unit, outsider(set, unit)]);
      return pickAsk(rng, answer, options.filter((o) => o !== answer).slice(0, 3), "patNext", {}, row(shown));
    }
    case "gap": {
      const hole = ri(rng, len, len * reps - 1);
      const shown = full.slice(0, len * reps).map((x, i) => (i === hole ? "❓" : x));
      const answer = full[hole]!;
      const options = uniq([...unit, outsider(set, unit)]);
      return pickAsk(rng, answer, options.filter((o) => o !== answer).slice(0, 3), "patGap", {}, row(shown));
    }
    case "fix": {
      const bad = ri(rng, len, len * reps - 1);
      const expected = full[bad]!;
      const wrong = pick(rng, uniq([...unit, outsider(set, unit)]).filter((x) => x !== expected));
      const shown = full.slice(0, len * reps).map((x, i) => (i === bad ? wrong : x));
      const positions = Array.from({ length: shown.length }, (_, i) => i + 1);
      const answer = bad + 1;
      return pickAsk(rng, answer, shuffle(rng, positions.filter((p) => p !== answer)).slice(0, 3), "patFix", {}, row(shown));
    }
    case "unit": {
      const answer = unit.join("");
      // A wrong option must never occur anywhere in the shown row (so rotations, cut-short and over-long units are out):
      // take same-length picture sequences that are absent from the row, those closest to the unit first.
      const shown = full.slice(0, len * reps);
      const occurs = (seq: string[]): boolean => shown.some((_, s) => s + len <= shown.length && seq.every((x, j) => shown[s + j] === x));
      let all: string[][] = [[]];
      for (let p = 0; p < len; p++) all = all.flatMap((prefix) => set.map((x) => [...prefix, x]));
      const apart = (seq: string[]): number => seq.filter((x, j) => x !== unit[j]).length;
      const absent = shuffle(rng, all.filter((seq) => !occurs(seq))).sort((a, b) => apart(a) - apart(b));
      const wrong = absent.slice(0, 3).map((seq) => seq.join(""));
      return pickAsk(rng, answer, wrong, "patUnit", {}, row(shown));
    }
    case "make": {
      const answer = Array.from({ length: len * 2 }, (_, i) => unit[i % len]!).join("");
      const broken = (variant: number): string => {
        const arr = Array.from({ length: len * 2 }, (_, i) => unit[i % len]!);
        arr[len + (variant % len)] = outsiderFor(set, unit[(variant + 1) % len]!);
        return arr.join("");
      };
      const wrong = distinct(answer, [broken(0), broken(1), [...unit].reverse().concat(unit.slice(0, 1)).concat(unit).slice(0, len * 2).join("")], 3, (k) => unit.join("") + set[k % 3]!.repeat(len));
      return pickAsk(rng, answer, wrong, "patMake", { unit: unit.join(" ") });
    }
    default: {
      // translate to another set
      const other = shuffle(rng, pick(rng, SETS.filter((s) => s[0] !== set[0]))).slice(0, 3);
      const L: Record<string, string> = { A: other[0]!, B: other[1]!, C: other[2]! };
      const render = (sh: string): string => Array.from({ length: 6 }, (_, i) => L[sh[i % sh.length]!]!).join("");
      const source = Array.from({ length: 6 }, (_, i) => unit[i % len]!);
      const answer = render(shape);
      const wrong = distinct(answer, Object.keys(SHAPES).filter((s) => s !== shape).map(render), 3, (k) => render("ABC").slice(k));
      return pickAsk(rng, answer, wrong, "patTranslate", {}, row(source));
    }
  }
}

function outsiderFor(set: string[], not: string): string {
  return set.find((x) => x !== not) ?? SETS.flat().find((x) => x !== not)!;
}

// ---------------------------------------------------------------- equals, balance and missing numbers

/**
 * A true or false equals-sign sentence. Up to G2 the sign also follows a single number ("7 = 8 − 1", "6 = 6",
 * "8 − 1 = 7"), so "=" is not read as "write the answer here"; older grades compare two sums.
 */
function sentence(rng: Rng, l: Level, num: () => number, truth: boolean, deltas: number[], forms: string[] = ["sums", "resultFirst", "difference", "same"], max = Infinity): string {
  const form = l.lv <= 2 ? pick(rng, forms) : "sums";
  const a = num();
  const b = num();
  if (form === "sums") {
    const c = num();
    const d = a + b - c + (truth ? 0 : pick(rng, deltas));
    // A false d can sit a step above the true one; resample rather than pass the level's ceiling (F-2026-12-16-5000).
    return d < 0 || d > max ? sentence(rng, l, num, truth, deltas, forms, max) : `${a} + ${b} = ${c} + ${d}`;
  }
  const shown = truth ? a : a + pick(rng, deltas.filter((x) => a + x >= 0));
  if (form === "same") return `${a} = ${shown}`;
  return form === "resultFirst" ? `${shown} = ${a + b} − ${b}` : `${a + b} − ${b} = ${shown}`;
}

/** Works out a sentence written with numbers, "+", "−" and "=". */
function isTrueSentence(statement: string): boolean {
  const [left, right] = statement.split(" = ").map((side) => side.replace(/ /g, "").split(/(?=[+−])/).reduce((sum, t) => sum + Number(t.replace("−", "-")), 0));
  return left === right;
}

/** A plain "find the missing number" question: titled for the task, not "Rule Calculator" for the keypad. */
const missing = (ask: Ask): Ask => ({ ...ask, title: "alg.missing" });

/**
 * F-2026-12-18-0405: the two slips on "4 + ? = 9". A child writes the 9 (what one side makes: "copied-total") or adds
 * every number shown, 4 + 9 ("added-all"). Only tags; the right answer is untouched.
 */
const equalSlips = (known: number, whole: number): [number, string][] => [[whole, "copied-total"], [known + whole, "added-all"]];

// tf sentence forms per variant: "sameAs" puts one number beside the sign (7 = 8 − 1), "compute" adds up both sides.
const TF_FORMS: Record<string, string[]> = { sameAs: ["same", "resultFirst"], compute: ["sums", "difference"] };

function equal(rng: Rng, l: Level, kind: string, variant?: string): Ask {
  const top = [10, 20, 20, 30, 50, 100, 100][l.lv]!;
  const num = (lo = 1) => ri(rng, lo, Math.max(lo + 2, Math.round(top * byTier(l.tier, 0.5, 0.8, 1) * 0.5)));
  switch (kind) {
    case "tf": {
      const statement = sentence(rng, l, num, rng() < 0.5, [1, -1, 2, -2], variant === undefined ? undefined : TF_FORMS[variant], top);
      const isTrue = isTrueSentence(statement);
      return pickAsk(rng, isTrue ? "§al.true" : "§al.false", [isTrue ? "§al.false" : "§al.true"], "eqTf", {}, text(statement));
    }
    case "balance": {
      const a = num();
      const b = num();
      // The hidden number is never 0 ("5 + 3 = 8 + ?" would just repeat the sign): c stays below the total.
      const minus = rng() < 0.3 && a - b >= 2;
      if (minus) {
        const c = ri(rng, 1, a - b - 1);
        return tagWrong(key(rng, a - b - c, "eqBalance", {}, `${a} − ${b} = ? + ${c}`, { spread: 3 }), [[a - b, "copied-total"]]);
      }
      const c = ri(rng, 1, Math.max(1, Math.min(a + b - 1, top)));
      return tagWrong(key(rng, a + b - c, "eqBalance", {}, `${a} + ${b} = ${c} + ?`, { spread: 3 }), [[a + b, "copied-total"], [a + b + c, "added-all"]]);
    }
    case "sorter": {
      const items: { id: string; label: string }[] = [];
      const truths: boolean[] = [];
      for (let i = 0; i < byTier(l.tier, 4, 5, 6); i++) {
        const label = sentence(rng, l, num, i % 2 === 0, [1, -1, 2], undefined, top);
        if (items.some((x) => x.label === label)) { i--; continue; }
        items.push({ id: `e${i}`, label });
        truths.push(isTrueSentence(label));
      }
      return sortRound(shuffle(rng, items), [{ id: "true", label: "§al.true", icon: "✅" }, { id: "false", label: "§al.false", icon: "❌" }], (id) => (truths[Number(id.slice(1))] ? "true" : "false"), "eqSorter");
    }
    case "missAdd": {
      const a = num();
      const b = num();
      // No variant also asks the result position now and then ("4 + 5 = ?"), so a hidden total is practised as well as a hidden addend (F-2026-12-16-4003).
      if (variant === undefined && rng() < 1 / 3) return missing(key(rng, a + b, "missing", {}, `${a} + ${b} = ?`, { spread: 3 }));
      const left = rng() < 0.5;
      const part = left ? `${a} + ?` : `? + ${a}`;
      // "equalsFirst" writes the total first (9 = 4 + ?); no variant writes it last (4 + ? = 9).
      return missing(tagWrong(key(rng, b, "missing", {}, variant === "equalsFirst" ? `${a + b} = ${part}` : `${part} = ${a + b}`, { spread: 3 }), equalSlips(a, a + b)));
    }
    case "missSub": {
      const a = num(2) + 2;
      const b = ri(rng, 1, a - 1);
      // "start" hides the number taken from (? − 3 = 4); "taken" hides the number taken away (7 − ? = 4); no variant mixes both.
      const hideStart = variant === "start" ? true : variant === "taken" ? false : rng() < 0.5;
      // F-2026-12-18-0405: "? − 3 = 4" is solved by adding, so only the copied 4 is named there; "7 − ? = 4" can also be added across.
      return missing(
        hideStart
          ? tagWrong(key(rng, a, "missing", {}, `? − ${b} = ${a - b}`, { spread: 3 }), [[a - b, "copied-total"]])
          : tagWrong(key(rng, b, "missing", {}, `${a} − ? = ${a - b}`, { spread: 3 }), [[a - b, "copied-total"], [a + a - b, "added-all"]]),
      );
    }
    case "missMul": {
      const a = ri(rng, 2, l.lv <= 2 ? 5 : 9);
      const b = ri(rng, 2, l.lv <= 2 ? 5 : 9);
      return missing(rng() < 0.5 ? key(rng, b, "missing", {}, `${a} × ? = ${a * b}`, { spread: 3 }) : key(rng, a, "missing", {}, `? × ${b} = ${a * b}`, { spread: 3 }));
    }
    case "missDiv": {
      const a = ri(rng, 2, 9);
      const b = ri(rng, 2, 9);
      return missing(rng() < 0.5 ? key(rng, b, "missing", {}, `${a * b} ÷ ? = ${a}`, { spread: 3 }) : key(rng, a * b, "missing", {}, `? ÷ ${b} = ${a}`, { spread: 6 }));
    }
    case "missMix": {
      const k = pick(rng, ["missAdd", "missSub", "missMul", "missDiv"]);
      return equal(rng, l, k);
    }
    default: {
      // compare two expressions without computing
      const a = ri(rng, 4, 9);
      const b = ri(rng, 4, 9);
      const shift = rng() < 0.4 ? 0 : pick(rng, [1, 2, -1, -2]);
      const c = a - 1;
      const d = b + 1 + shift;
      const x = `${a} + ${b}`;
      const y = `${c} + ${d}`;
      const total = a + b - (c + d);
      const sign = total === 0 ? "=" : total > 0 ? ">" : "<";
      return pickAsk(rng, sign, ["<", ">", "="].filter((s) => s !== sign), "eqCompare", {}, text(`${x}   ?   ${y}`));
    }
  }
}

// ---------------------------------------------------------------- sequences

const lin = (a: number, b: number, times = false): string => `${a === 1 ? "" : times ? `${a} × ` : String(a)}n${b > 0 ? ` + ${b}` : b < 0 ? ` − ${-b}` : ""}`;

function seqOf(rng: Rng, l: Level): { start: number; step: number; terms: number[] } {
  const steps = l.lv <= 2 ? (l.tier <= 1 ? [2, 5, 10] : [2, 3, 5, 10]) : l.lv === 3 ? [3, 4, 6, 7, 8, 9] : [3, 4, 6, 7, 9, 11, 12, 25];
  const sign = l.lv >= 2 && rng() < 0.3 ? -1 : 1;
  const step = pick(rng, l.lv === 2 && l.tier >= 2 && rng() < 0.4 ? [100] : steps) * sign;
  const start = sign > 0 ? ri(rng, 1, 30) : ri(rng, 60, 200);
  return { start, step, terms: Array.from({ length: 8 }, (_, i) => start + step * i) };
}

function seq(rng: Rng, l: Level, kind: string, variant?: string): Ask {
  const { start, step, terms } = seqOf(rng, l);
  const word = (s: number): string => (s > 0 ? `§al.add ${s}` : `§al.sub ${-s}`);
  switch (kind) {
    case "next": {
      const k = byTier(l.tier, 4, 4, 5);
      return key(rng, terms[k]!, "seqNext", {}, `${terms.slice(0, k).join(", ")}, ?`, { spread: Math.abs(step) });
    }
    case "fill": {
      const k = 5;
      const hole = ri(rng, 1, k - 2);
      return key(rng, terms[hole]!, "seqFill", {}, terms.slice(0, k).map((t, i) => (i === hole ? "?" : t)).join(", "), { spread: Math.abs(step) });
    }
    case "broken": {
      const bad = ri(rng, 2, 4);
      const shown = terms.slice(0, 6);
      const wrongVal = [1, -1, 2, -2, 3, -3, 4, -4, 5, 6, 7, 8, 9, 10, 11, 12].map((d) => shown[bad]! + d).find((v) => !shown.includes(v))!;
      shown[bad] = wrongVal;
      return pickAsk(rng, wrongVal, shown.filter((_, i) => i !== bad).slice(0, 3), "seqBroken", {}, text(shown.join(", ")));
    }
    case "rule": {
      const answer = word(step);
      const wrong = distinct(answer, [word(-step), word(step + 1), word(step - 1), word(step * 2)], 3, (k) => word(step + k + 2));
      return pickAsk(rng, answer, wrong, "seqRule", {}, text(terms.slice(0, 5).join(", ")));
    }
    case "sentence": {
      const answer = `§al.start ${start} · ${word(step)}`;
      const wrong = distinct(answer, [`§al.start ${start} · ${word(-step)}`, `§al.start ${start + step} · ${word(step)}`, `§al.start ${start} · ${word(step + 1)}`], 3, (k) => `§al.start ${start + k} · ${word(step)}`);
      return pickAsk(rng, answer, wrong, "seqSentence", {}, text(terms.slice(0, 5).join(", ")));
    }
    case "feature": {
      for (let attempt = 0; attempt < 60; attempt++) {
        const s0 = ri(rng, 1, 20);
        const st = pick(rng, [2, 3, 5, 4, 7]);
        const t = Array.from({ length: 6 }, (_, i) => s0 + st * i);
        const facts: [string, boolean][] = [
          ["alt", t.every((v, i) => i === 0 || (v % 2 !== t[i - 1]! % 2))],
          ["allEven", t.every((v) => v % 2 === 0)],
          ["allOdd", t.every((v) => v % 2 === 1)],
          ["end05", t.every((v) => v % 5 === 0)],
          ["multiples", t.every((v) => v % st === 0)],
        ];
        const trues = facts.filter(([, ok]) => ok);
        const falses = facts.filter(([, ok]) => !ok);
        if (trues.length < 1 || falses.length < 3) continue;
        const good = pick(rng, trues)[0];
        return pickAsk(rng, `§al.f.${good}`, shuffle(rng, falses).slice(0, 3).map(([f]) => `§al.f.${f}`), "seqFeature", { rule: `${st}` }, text(t.join(", ")));
      }
      return pickAsk(rng, "§al.f.alt", ["§al.f.allEven", "§al.f.allOdd", "§al.f.end05"], "seqFeature", { rule: "3" }, text("4, 7, 10, 13, 16, 19"));
    }
    case "grow": {
      // G1 extends a pattern that gains 1 or 2 tiles to a nearby step; far steps are G5 position-to-term.
      const g1 = l.lv <= 1;
      const a = pick(rng, g1 ? [1, 2] : [2, 3, 4, 5]);
      // a = 1, b = 0 would make the answer the step number printed in the question.
      // G1 varies the start offset so a session has enough different patterns, with answers within 20.
      const b = g1 ? ri(rng, a === 1 ? 1 : 0, 8) : pick(rng, [1, 2, 3]);
      const t = Array.from({ length: g1 ? 3 : 4 }, (_, i) => a * (i + 1) + b);
      // "far" looks one step further (step 5 or 6) than the next-step default (4 or 5); 2 × 6 + 8 is still 20.
      const n = g1 ? (variant === "far" ? ri(rng, 5, 6) : ri(rng, 4, 5)) : ri(rng, 5, byTier(l.tier, 6, 8, 10));
      if (g1) {
        // G1 draws steps 1 to 3 as rows of tiles and asks in a short prompt that names the tiles.
        const ask = key(rng, a * n + b, "seqGrowTiles", { n }, `${n} → ?`, { spread: a });
        return { ...ask, payload: { ...ask.payload, picture: { kind: "stairs", steps: t } } };
      }
      return key(rng, a * n + b, "seqGrow", { n, k: t.length }, `${t.join(", ")}, …`, { spread: a });
    }
    case "posRule": {
      const a = pick(rng, [2, 3, 4, 5, 6]);
      const b = pick(rng, [1, 2, 3, -1, -2, 5]);
      const times = l.lv <= 5;
      const t = Array.from({ length: 4 }, (_, i) => a * (i + 1) + b);
      const answer = lin(a, b, times);
      const wrong = distinct(answer, [lin(a, b + 1, times), lin(a + 1, b, times), lin(b > 0 ? b : a + 2, a, times), lin(a, -b || 2, times)], 3, (k) => lin(a + k + 1, b, times));
      return pickAsk(rng, answer, wrong, l.lv <= 5 ? "seqPosRule" : "seqNth", {}, text(t.join(", ")));
    }
    case "far": {
      const a = pick(rng, [2, 3, 4, 5]);
      const b = pick(rng, [1, 2, 3]);
      const n = pick(rng, [20, 30, 50, 100]);
      return key(rng, a * n + b, "seqFar", { n, rule: lin(a, b, true) }, `${n} → ?`, { spread: a, maxLen: 6 });
    }
    case "twin": {
      const a = pick(rng, [2, 3, 5]);
      const k = pick(rng, [2, 3, 4]);
      const i = ri(rng, 2, 6);
      return key(rng, a * k * i, "seqTwin", { a, b: a * k }, `(${a * i}, ?)`, { spread: a });
    }
    default: {
      const k = pick(rng, [2, 3, 4, 5]);
      const a = ri(rng, 1, 4);
      const pairs = [1, 2, 3].map((i) => `(${a * i}, ${a * k * i})`).join("  ");
      const answer = `×${k}`;
      return pickAsk(rng, answer, [2, 3, 4, 5, 6].filter((x) => x !== k).slice(0, 3).map((x) => `×${x}`), "seqLink", {}, text(pairs));
    }
  }
}

// ---------------------------------------------------------------- function machines

type Op = { sym: "×" | "+" | "−"; k: number };
const apply = (op: Op, x: number): number => (op.sym === "×" ? x * op.k : op.sym === "+" ? x + op.k : x - op.k);
const opLabel = (op: Op): string => `${op.sym} ${op.k}`;

function machine(rng: Rng, l: Level, kind: string): Ask {
  const mul = (): Op => ({ sym: "×", k: ri(rng, 2, l.lv <= 3 ? 5 : 9) });
  const add = (): Op => ({ sym: "+", k: ri(rng, 2, l.lv <= 3 ? 9 : 20) });
  const op = rng() < 0.6 ? mul() : add();
  switch (kind) {
    case "out": {
      if (l.lv <= 1) {
        // G1-ALG-6 says "add 2", not times or take away: an add-only machine "+ k" with k up to 5, output within 20.
        const k = ri(rng, 1, 5);
        const g1: Op = { sym: "+", k };
        const gx = ri(rng, 2, 15);
        return key(rng, apply(g1, gx), "machOut", { rule: opLabel(g1), x: gx }, `${opLabel(g1)} : ${gx} → ?`, { spread: 3 });
      }
      const x = ri(rng, 2, 9);
      return key(rng, apply(op, x), "machOut", { rule: opLabel(op), x }, `${opLabel(op)} : ${x} → ?`, { spread: 3 });
    }
    case "rule": {
      const xs = [2, 4, 6];
      const table = xs.map((x) => `${x} → ${apply(op, x)}`).join("   ");
      const candidates: Op[] = [];
      for (const sym of ["×", "+", "−"] as const) for (let k = 1; k <= 12; k++) candidates.push({ sym, k });
      const fits = (c: Op): boolean => xs.every((x) => apply(c, x) === apply(op, x));
      const wrong = shuffle(rng, candidates.filter((c) => !fits(c) && (c.sym === op.sym || c.k === op.k || apply(c, xs[0]!) === apply(op, xs[0]!)))).slice(0, 3).map(opLabel);
      return pickAsk(rng, opLabel(op), wrong, "machRule", {}, text(table));
    }
    case "two": {
      const m = ri(rng, 2, 5);
      const a = ri(rng, 1, 6);
      const xs = [1, 2, 3];
      const table = xs.map((x) => `${x} → ${x * m + a}`).join("   ");
      const label = (mm: number, aa: number): string => `× ${mm}, + ${aa}`;
      const answer = label(m, a);
      const wrong = distinct(answer, [label(a, m), label(m, a + 1), label(m + 1, a), `+ ${a}, × ${m}`], 3, (k) => label(m + k + 1, a));
      return pickAsk(rng, answer, wrong, "machTwo", {}, text(table));
    }
    case "reverse": {
      const m = ri(rng, 2, 6);
      const a = ri(rng, 1, 9);
      const x = ri(rng, 2, 12);
      return key(rng, x, "machReverse", { m, a, out: m * x + a }, `× ${m}, + ${a} → ${m * x + a}`, { spread: 3 });
    }
    case "build": {
      const m = ri(rng, 2, 6);
      const a = ri(rng, 1, 9);
      const label = (mm: number, aa: number): string => `× ${mm}, + ${aa}`;
      const answer = label(m, a);
      const wrong = distinct(answer, [label(a, m), `+ ${a}, × ${m}`, label(m, a + 1), label(m + 1, a)], 3, (k) => label(m + k + 1, a));
      return pickAsk(rng, answer, wrong, "machBuild", { expr: lin(m, a) }, text(`${lin(m, a)}`));
    }
    default: {
      const xs = [1, 2, 3, 4];
      const m = ri(rng, 2, byTier(l.tier, 6, 9, 12));
      const hole = ri(rng, 2, 3);
      const table = xs.map((x, i) => `${x} → ${i === hole ? "?" : x * m}`).join("   ");
      return key(rng, xs[hole]! * m, "machTable", {}, table, { spread: m });
    }
  }
}

// ---------------------------------------------------------------- algebra

/** `3a`, `a`, `-a` and so on. */
const term = (c: number, v: string): string => (c === 1 ? v : c === -1 ? `−${v}` : c < 0 ? `−${-c}${v}` : `${c}${v}`);
const joinTerms = (parts: [number, string][]): string => {
  const live = parts.filter(([c]) => c !== 0);
  if (live.length === 0) return "0";
  return live.map(([c, v], i) => (i === 0 ? term(c, v) : c < 0 ? ` − ${term(-c, v)}` : ` + ${term(c, v)}`)).join("");
};

const WORDS: { id: string; expr: string; level: number }[] = [
  { id: "more5", expr: "n + 5", level: 5 }, { id: "less3", expr: "n − 3", level: 5 }, { id: "times4", expr: "4 × n", level: 5 }, { id: "half", expr: "n ÷ 2", level: 5 }, { id: "share5", expr: "n ÷ 5", level: 5 },
  { id: "twiceMore3", expr: "2n + 3", level: 6 }, { id: "twiceSum4", expr: "2(n + 4)", level: 6 }, { id: "threeLess5", expr: "3n − 5", level: 6 }, { id: "sumDouble", expr: "n + 2n", level: 6 }, { id: "fourLessThree", expr: "4 − 3n", level: 6 },
];

function algebra(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "box1": {
      const mulIt = rng() < 0.4;
      if (mulIt) {
        const a = ri(rng, 2, 9);
        const x = ri(rng, 2, 12);
        return key(rng, x, "box", {}, `${a} × □ = ${a * x}`, { spread: 3 });
      }
      const a = ri(rng, 5, 60);
      const x = ri(rng, 5, 60);
      return key(rng, x, "box", {}, rng() < 0.5 ? `□ + ${a} = ${a + x}` : `${a + x} − □ = ${a}`, { spread: 5 });
    }
    case "box2": {
      const m = ri(rng, 2, 6);
      const x = ri(rng, 2, 9);
      const a = ri(rng, 1, 9);
      return key(rng, x, "boxTwo", {}, `${m} × □ + ${a} = ${m * x + a}`, { spread: 2 });
    }
    case "letter": {
      const pool = WORDS.filter((w) => w.level <= Math.max(5, l.lv));
      const w = pick(rng, l.lv >= 6 ? pool.filter((x) => x.level === 6) : pool);
      const wrong = shuffle(rng, WORDS.filter((x) => x.expr !== w.expr)).slice(0, 3).map((x) => x.expr);
      return pickAsk(rng, w.expr, wrong, "letterExpr", { $w: `al.w.${w.id}` });
    }
    case "formula": {
      const type = pick(rng, ["perimeter", "area", "linear"]);
      if (type === "perimeter") {
        const w = ri(rng, 2, 9);
        const len = ri(rng, w, 15);
        return key(rng, 2 * (len + w), "formula", { f: "P = 2 × (l + w)", values: `l = ${len}, w = ${w}` }, `2 × (${len} + ${w})`, { spread: 4 });
      }
      if (type === "area") {
        const w = ri(rng, 2, 9);
        const len = ri(rng, 3, 12);
        return key(rng, len * w, "formula", { f: "A = l × w", values: `l = ${len}, w = ${w}` }, `${len} × ${w}`, { spread: 4 });
      }
      const m = ri(rng, 2, 6);
      const a = ri(rng, 1, 9);
      const n = ri(rng, 2, 9);
      return key(rng, m * n + a, "formula", { f: `T = ${m} × n + ${a}`, values: `n = ${n}` }, `${m} × ${n} + ${a}`, { spread: 4 });
    }
    case "negSub": {
      const a = -ri(rng, 1, 6);
      if (rng() < 0.4) return key(rng, a * a, "negSub", { e: "a²", a }, `(${a})²`, { neg: true, spread: 3 });
      const m = ri(rng, 2, 6);
      const c = ri(rng, 1, 9);
      return key(rng, m * a + c, "negSub", { e: `${m}a + ${c}`, a }, `${m} × (${a}) + ${c}`, { neg: true, spread: 3 });
    }
    case "bracket": {
      const a = -ri(rng, 1, 6);
      const m = ri(rng, 2, 6);
      const c = ri(rng, 1, 9);
      const answer = `${m} × (${a}) + ${c}`;
      const wrong = distinct(answer, [`${m} × ${-a} + ${c}`, `${m} + (${a}) + ${c}`, `${m} × (${a}) − ${c}`, `(${m} × ${-a}) + (${-c})`], 3, (k) => `${m + k} × (${a}) + ${c}`);
      return pickAsk(rng, answer, wrong, "bracket", { e: `${m}a + ${c}`, a });
    }
    case "eq1": {
      const type = pick(rng, ["add", "mul", "sub", "div"]);
      const x = ri(rng, 2, 12);
      const k = ri(rng, 2, 9);
      if (type === "add") return key(rng, x, "eqSolve", {}, `n + ${k + 3} = ${x + k + 3}`, { spread: 3 });
      if (type === "mul") return key(rng, x, "eqSolve", {}, `${k} × n = ${k * x}`, { spread: 3 });
      if (type === "sub") return key(rng, x + k, "eqSolve", {}, `n − ${k} = ${x}`, { spread: 3 });
      return key(rng, x * k, "eqSolve", {}, `n ÷ ${k} = ${x}`, { spread: 3 });
    }
    case "eq2": {
      const m = ri(rng, 2, 6);
      const x = ri(rng, 2, 10);
      const a = ri(rng, 1, 12);
      const minus = rng() < 0.3;
      return key(rng, x, "eqSolve", {}, minus ? `${m}x − ${a} = ${m * x - a}` : `${m}x + ${a} = ${m * x + a}`, { spread: 2 });
    }
    case "checkX": {
      const m = ri(rng, 2, 6);
      const x = ri(rng, 2, 9);
      const a = ri(rng, 1, 9);
      const isRight = rng() < 0.5;
      const claim = isRight ? x : x + pick(rng, [1, -1, 2]);
      return pickAsk(rng, isRight ? "§al.yes" : "§al.no", [isRight ? "§al.no" : "§al.yes"], "checkX", { eq: `${m}x + ${a} = ${m * x + a}`, x: claim });
    }
    case "pairs": {
      const sum = pick(rng, [10, 12, 8, 6]);
      const good = shuffle(rng, Array.from({ length: Math.floor(sum / 2) }, (_, i) => sum - i - 1).filter((a) => a > sum - a)).slice(0, 3);
      const reversed = good.slice(0, 2).map((a) => sum - a);
      const others = [sum + 1, sum + 2].map((s) => `${s - 3}+${3}`);
      const labelOf = (a: number, b: number): string => `${a} + ${b}`;
      const items = [...good.map((a) => ({ id: `${a}+${sum - a}`, label: labelOf(a, sum - a) })), ...reversed.map((a) => ({ id: `${a}+${sum - a}`, label: labelOf(a, sum - a) })), ...others.map((o) => ({ id: o, label: o.replace("+", " + ") }))];
      return catchRound(rng, "§al.o.pair", items, good.map((a) => `${a}+${sum - a}`), "pairsCatch", { sum });
    }
    case "like": {
      const letters = ["a", "b", "x"];
      const items: { id: string; label: string }[] = [];
      const likes = new Map<string, boolean>();
      for (let i = 0; i < 4; i++) {
        const v = pick(rng, letters);
        const like = i % 2 === 0;
        const w = like ? v : letters.find((q) => q !== v)!;
        const label = `${ri(rng, 2, 9)}${v} & ${ri(rng, 2, 9)}${w}`;
        if (items.some((x) => x.label === label)) { i--; continue; }
        items.push({ id: `p${i}`, label });
        likes.set(`p${i}`, like);
      }
      return sortRound(shuffle(rng, items), [{ id: "like", label: "§al.likeTerms", icon: "🤝" }, { id: "unlike", label: "§al.unlikeTerms", icon: "↔️" }], (id) => (likes.get(id) ? "like" : "unlike"), "likeSort");
    }
    case "collect": {
      const two = l.tier >= 2 && rng() < 0.6;
      const ca = [ri(rng, 2, 6), ri(rng, 1, 4), -ri(rng, 1, 2)];
      const cb = two ? [ri(rng, 1, 5), ri(rng, 1, 3)] : [];
      const exprParts: [number, string][] = [[ca[0]!, "a"], [ca[1]!, "a"], [ca[2]!, "a"], ...cb.map((c): [number, string] => [c, "b"])];
      const sa = ca.reduce((x, y) => x + y, 0);
      const sb = cb.reduce((x, y) => x + y, 0);
      const answer = joinTerms([[sa, "a"], [sb, "b"]]);
      const wrongs = [joinTerms([[sa + 2 * Math.abs(ca[2]!), "a"], [sb, "b"]]), joinTerms([[sa, "a"], [-sb, "b"]]), `${sa + sb}ab`, joinTerms([[sa - 1, "a"], [sb + 1, "b"]]), joinTerms([[sa + 1, "a"], [sb, "b"]])];
      return pickAsk(rng, answer, distinct(answer, wrongs, 3, (k) => joinTerms([[sa + k, "a"], [sb, "b"]])), "collect", { e: joinTerms(exprParts) });
    }
    case "slipCollect": {
      const lines: string[] = [];
      let wrongLine = "";
      for (let i = 0; i < 4; i++) {
        const c1 = ri(rng, 2, 6);
        const c2 = ri(rng, 1, 5);
        const v = pick(rng, ["a", "b", "x"]);
        const expr = `${c1}${v} + ${c2}${v}`;
        if (lines.some((x) => x.startsWith(expr))) { i--; continue; }
        const bad = i === 2;
        const result = bad ? pick(rng, [`${c1 + c2}${v}²`, `${c1 * c2}${v}`, `${c1 + c2}`]) : `${c1 + c2}${v}`;
        lines.push(`${expr} = ${result}`);
        if (bad) wrongLine = `${expr} = ${result}`;
      }
      return pickAsk(rng, wrongLine, lines.filter((x) => x !== wrongLine), "slipHunt", {});
    }
    case "expand": {
      const k = ri(rng, 2, 6);
      const c = ri(rng, 1, 9);
      const minus = rng() < 0.4;
      const inner = minus ? `x − ${c}` : `x + ${c}`;
      const answer = minus ? `${k}x − ${k * c}` : `${k}x + ${k * c}`;
      const wrong = distinct(answer, [minus ? `${k}x − ${c}` : `${k}x + ${c}`, minus ? `${k}x + ${k * c}` : `${k}x − ${k * c}`, `x + ${k * c}`, `${k + c}x`], 3, (j) => `${k}x + ${k * c + j}`);
      return pickAsk(rng, answer, wrong, "expand", { e: `${k}(${inner})` });
    }
    case "slipExpand": {
      const lines: string[] = [];
      let wrongLine = "";
      for (let i = 0; i < 4; i++) {
        const k = ri(rng, 2, 6);
        const c = ri(rng, 1, 9);
        const minus = rng() < 0.4;
        const bad = i === 1;
        const inner = minus ? `x − ${c}` : `x + ${c}`;
        const right = minus ? `${k}x − ${k * c}` : `${k}x + ${k * c}`;
        const slip = minus ? `${k}x + ${k * c}` : `${k}x + ${c}`;
        const line = `${k}(${inner}) = ${bad ? slip : right}`;
        if (lines.includes(line)) { i--; continue; }
        lines.push(line);
        if (bad) wrongLine = line;
      }
      return pickAsk(rng, wrongLine, lines.filter((x) => x !== wrongLine), "slipHunt", {});
    }
    case "story": {
      const k = ri(rng, 2, 6);
      const c = ri(rng, 1, 9);
      const p = ri(rng, 2, 9);
      const t = k * p + c;
      const answer = `${k}p + ${c} = ${t}`;
      const wrong = distinct(answer, [`${k}p = ${t} + ${c}`, `p + ${c} = ${t}`, `${k}p − ${c} = ${t}`, `${k} + p + ${c} = ${t}`], 3, (j) => `${k + j}p + ${c} = ${t}`);
      return pickAsk(rng, answer, wrong, "storyEq", { k, c, t });
    }
    default: {
      const m = ri(rng, 2, 6);
      const a = ri(rng, 1, 12);
      const x = ri(rng, 2, 12);
      return key(rng, x, "thinkNumber", { m, a, t: m * x + a }, `${m} × ? + ${a} = ${m * x + a}`, { spread: 3 });
    }
  }
}

export function rollPatternia(spec: AlgSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "beads": return beadString(rng, l);
    case "echo": return echoBeat(rng, l);
    case "stepdial": return stepDial(rng, l);
    case "prints": return footprintTrail(rng, l);
    case "depottrain": return depotTrain(rng, l);
    case "tunnelwagon": return tunnelWagon(rng, l);
    case "frogpond": return frogPond(rng, l);
    case "fib": return fibFinder(rng, l);
    case "batcave": return batCave(rng, l);
    case "keychest": return keyChest(rng, l);
    case "harbour": return harbourScale(rng, l);
    case "bridges": return harbourBridges(rng, l);
    case "tipcall": return tipCall(rng, l);
    case "lights": return stageLights(rng, l);
    case "mend": return mendBeat(rng, l);
    case "splice": return spliceTune(rng, l);
    case "rewind": return rewindTape(rng, l);
    case "parade": return paradeMarch(rng, l);
    case "gift": return giftSong(rng, l);
    case "stamp": return flagStamp(rng, l);
    case "dub": return twinShow(rng, l);
    case "lantern": return lanternConcert(rng, l);
    case "growtiles": return growTiles(rng, l);
    case "tileorder": return tileOrder(rng, l);
    case "pattern": return pattern(rng, l, spec.kind);
    case "equal": return equal(rng, l, spec.kind, spec.variant);
    case "seq": return seq(rng, l, spec.kind, spec.variant);
    case "machine": return machine(rng, l, spec.kind);
    case "algebra": return algebra(rng, l, spec.kind);
  }
}

void opts;

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollPatternia);
