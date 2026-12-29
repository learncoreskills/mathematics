import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, clean, keypadAsk, opts, pick, pickAsk, ri, sortRound, type Ask, type Level } from "./common.js";
import { tagBaskets } from "./tagbaskets.js";
import { evenUp } from "./evenup.js";
import { sayTray } from "./saytray.js";
import { showHow } from "./showhow.js";
import { partyCups } from "./partycups.js";
import { kitCheck } from "./kitcheck.js";
import { bridge } from "./bridge.js";
import { wontFit } from "./wontfit.js";
import { worldGameDefiner } from "./defineGame.js";

// Puzzleton (problem solving and reasoning): a detective city of stories, clues and slips. Story templates take their
// numbers and objects from the seeded rng; reasoning pools (claims, flaws, evidence) are written in both languages.

export type PsrSpec =
  | { world: "psr"; family: "early"; kind: "quantity" | "fair" | "explain" | "enough" | "tryAgain" }
  | { world: "psr"; family: "baskets" }
  | { world: "psr"; family: "evenUp" }
  | { world: "psr"; family: "sayTray" }
  | { world: "psr"; family: "showHow" }
  | { world: "psr"; family: "partyCups" }
  | { world: "psr"; family: "kitCheck" }
  | { world: "psr"; family: "bridge" }
  | { world: "psr"; family: "wontFit" }
  | { world: "psr"; family: "story"; kind: "join" | "separate" | "compare" | "partWhole" | "groups" | "share" | "unknownStart" | "unknownChange" | "mixed" | "chooseOp" | "sentence" | "sortWords" | "represent" | "twoStep" | "barModel" | "timesAs" | "timesVsMore" | "fractionBar" | "convertSolve" | "shopTrip" }
  | { world: "psr"; family: "check"; kind: "inverse" | "spotWrong" | "sense" | "missingInfo" | "surplusInfo" | "explain" | "flawed" | "errorSort" | "calcKeys" | "whenCalc" | "reasonable" }
  | { world: "psr"; family: "combo"; kind: "count" | "list" | "missing" }
  | { world: "psr"; family: "claim"; kind: "ast" | "astSort" | "counter" | "proofPicture" | "proofLetters" | "evidence" | "consecutive" }
  | { world: "psr"; family: "heuristic"; kind: "backwards" | "simpler" | "pattern" | "whatNeed" };

const text = (t: string) => ({ kind: "text", text: t });
const row = (items: string[]) => ({ kind: "row", items });
const key = (rng: Rng, answer: number, prompt: string, vars: Ask["vars"], expr: string, config: Parameters<typeof keypadAsk>[5] = {}): Ask => keypadAsk(rng, answer, prompt, vars, expr, { maxLen: 6, ...config });
const yesNo = (rng: Rng, yes: boolean, prompt: string, vars: Ask["vars"], picture?: unknown): Ask => pickAsk(rng, yes ? "§ps.yes" : "§ps.no", [yes ? "§ps.no" : "§ps.yes"], prompt, vars, picture);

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

const THINGS = ["apples", "marbles", "stickers", "coins", "cookies", "balloons"];
const NAMES = ["Mia", "Leo", "Ana", "Sam"];

// ---------------------------------------------------------------- kindergarten

function early(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "quantity": {
      const a = ri(rng, 1, 6);
      let b = ri(rng, 1, 6);
      if (b === a) b = a + 1;
      const more = rng() < 0.5;
      const first = more ? a > b : a < b;
      return pickAsk(rng, first ? "§ps.first" : "§ps.second", [first ? "§ps.second" : "§ps.first"], "qtyWords", { $w: more ? "ps.more" : "ps.fewer" }, row(["🍎".repeat(a), "🍎".repeat(b)]));
    }
    case "fair": {
      const k = pick(rng, [2, 3, 4]);
      const each = ri(rng, 1, byTier(l.tier, 3, 4, 5));
      return key(rng, each, "fairShare", { n: each * k, k, $things: `ps.n.${pick(rng, THINGS)}` }, `${each * k} ÷ ${k}`, { spread: 2 });
    }
    case "explain": {
      const n = ri(rng, 3, 9);
      return pickAsk(rng, "§ps.ex.counted", ["§ps.ex.guess", "§ps.ex.said", "§ps.ex.looks"], "explainWhy", { n });
    }
    case "enough": {
      const a = ri(rng, 3, 8);
      const enough = rng() < 0.5;
      const b = enough ? a + ri(rng, 0, 2) : a - ri(rng, 1, 2);
      return yesNo(rng, b >= a, "enoughFor", { a, b });
    }
    default:
      return pickAsk(rng, "§ps.try.another", ["§ps.try.quit", "§ps.try.same", "§ps.try.shout"], "tryAgain", {});
  }
}

// ---------------------------------------------------------------- word problems

function story(rng: Rng, l: Level, kind: string): Ask {
  const name = pick(rng, NAMES);
  const other = pick(rng, NAMES.filter((n) => n !== name));
  const things = `ps.n.${pick(rng, THINGS)}`;
  const hi = byTier(l.tier, 9, 20, 60) * (l.lv >= 3 ? 2 : 1);
  const a = ri(rng, 2, hi);
  const b = ri(rng, 2, hi);
  const base = { name, other, $things: things };
  switch (kind) {
    case "mixed": {
      const k = pick(rng, ["join", "separate", "compare", "partWhole", ...(l.lv >= 2 ? ["groups", "share"] : [])]);
      return story(rng, l, k);
    }
    case "join": return key(rng, a + b, "psStoryJoin", { ...base, a, b }, `${a} + ${b}`, { spread: 3 });
    case "separate": {
      const big = Math.max(a, b) + 1;
      const small = Math.min(a, b);
      return key(rng, big - small, "storySeparate", { ...base, a: big, b: small }, `${big} − ${small}`, { spread: 3 });
    }
    case "compare": {
      const big = Math.max(a, b) + 1;
      const small = Math.min(a, b);
      return key(rng, big - small, "storyCompare", { ...base, a: big, b: small }, `${big} − ${small}`, { spread: 3 });
    }
    case "partWhole": {
      const total = Math.max(a, b) + 2;
      const part = Math.min(a, b);
      return key(rng, total - part, "storyPart", { ...base, a: part, total }, `${total} − ${part}`, { spread: 3 });
    }
    case "groups": {
      const k = ri(rng, 2, 6);
      const n = ri(rng, 2, 9);
      return key(rng, k * n, "storyGroups", { ...base, k, n }, `${k} × ${n}`, { spread: 3 });
    }
    case "share": {
      const k = ri(rng, 2, 6);
      const n = ri(rng, 2, 9);
      return key(rng, n, "storyShare", { ...base, k, total: k * n }, `${k * n} ÷ ${k}`, { spread: 2 });
    }
    case "unknownStart": return key(rng, a, "storyStart", { ...base, b, total: a + b }, `? + ${b} = ${a + b}`, { spread: 3 });
    case "unknownChange": return key(rng, b, "storyChange", { ...base, a, total: a + b }, `${a} + ? = ${a + b}`, { spread: 3 });
    case "chooseOp": {
      const join = rng() < 0.5;
      return pickAsk(rng, join ? "+" : "−", [join ? "−" : "+"], join ? "chooseOpJoin" : "chooseOpSep", { ...base, a: Math.max(a, b) + 1, b: Math.min(a, b) });
    }
    case "sentence": {
      const t = pick(rng, ["join", "separate", "groups"]);
      const x = Math.max(a, b) + 1;
      const y = Math.min(a, b);
      const k = ri(rng, 2, 6);
      const n = ri(rng, 2, 9);
      const [answer, near, vars, prompt]: [string, string[], Ask["vars"], string] =
        t === "join" ? [`${x} + ${y} = ${x + y}`, [`${x} − ${y} = ${x - y}`, `${x} + ${y} = ${x + y + 1}`, `${y} − ${x} = ${y - x}`], { ...base, a: x, b: y }, "sentJoin"]
        : t === "separate" ? [`${x} − ${y} = ${x - y}`, [`${x} + ${y} = ${x + y}`, `${x} − ${y} = ${x - y + 1}`, `${y} − ${x} = ${y - x}`], { ...base, a: x, b: y }, "sentSeparate"]
        : [`${k} × ${n} = ${k * n}`, [`${k} + ${n} = ${k + n}`, `${k * n} ÷ ${k} = ${n}`, `${k} × ${n} = ${k * n + k}`], { ...base, k, n }, "sentGroups"];
      return pickAsk(rng, answer, near.filter((x2) => !x2.includes("= -")).slice(0, 3), prompt, vars);
    }
    case "sortWords": {
      const plus = shuffle(rng, ["inAll", "altogether", "total", "getsMore"]).slice(0, 3);
      const minus = shuffle(rng, ["left", "takeAway", "fewer", "givesAway"]).slice(0, byTier(l.tier, 2, 3, 3));
      return sortRound(shuffle(rng, [...plus, ...minus].map((w) => ({ id: w, label: `§ps.kw.${w}` }))), [{ id: "plus", label: "+", icon: "➕" }, { id: "minus", label: "−", icon: "➖" }], (id) => (plus.includes(id) ? "plus" : "minus"), "sortWords");
    }
    case "represent": {
      const x = ri(rng, 1, 5);
      const y = ri(rng, 1, 5);
      const label = (p: number, q: number): string => `${"🟦".repeat(p)}${"🟥".repeat(q)}`;
      const answer = label(x, y);
      const wrong = [label(y, x), label(x + 1, y), label(x, y + 1), label(x + y, 0)].filter((s) => s !== answer);
      return pickAsk(rng, answer, [...new Set(wrong)].slice(0, 3), "drawStory", { x, y });
    }
    case "twoStep": {
      const total = ri(rng, 5, byTier(l.tier, 20, 40, 80));
      const add = ri(rng, 2, 20);
      const out = ri(rng, 1, total + add - 1);
      return key(rng, total + add - out, "twoStepStory", { ...base, a: total, b: add, c: out }, `${total} + ${add} − ${out}`, { spread: 3 });
    }
    case "barModel": {
      const total = a + b;
      const answer = `${total} = ${a} + ?`;
      const wrong = [`${a} = ${total} + ?`, `${total} = ${a} × ?`, `? = ${total} + ${a}`];
      return pickAsk(rng, answer, wrong, "whichBar", { ...base, total, a });
    }
    case "timesAs": {
      const k = ri(rng, 2, 6);
      const n = ri(rng, 2, 12);
      return key(rng, k * n, "timesAsMany", { ...base, n, k }, `${k} × ${n}`, { spread: 3 });
    }
    case "timesVsMore": {
      const k = ri(rng, 2, 5);
      const n = ri(rng, 3, 10);
      const times = rng() < 0.5;
      const answer = times ? k * n : n + k;
      return numPick(rng, answer, [times ? n + k : k * n, answer + 1, answer - 1], times ? "timesAsMany" : "moreThanStory", { ...base, n, k });
    }
    case "fractionBar": {
      const d = pick(rng, [3, 4, 5, 6]);
      const unit = ri(rng, 2, 9);
      const k = ri(rng, 1, d - 1);
      return key(rng, unit * k, "fractionBarStory", { ...base, total: unit * d, d, k }, `${unit * d} ÷ ${d} × ${k}`, { spread: unit });
    }
    case "convertSolve": {
      const c = pick(rng, [20, 25, 50]);
      const m = ri(rng, 2, 6);
      return key(rng, (m * 100) / c, "convertCut", { m, c }, `${m * 100} ÷ ${c}`, { spread: 2 });
    }
    default: {
      const k = ri(rng, 2, 6);
      const price = pick(rng, [1.5, 2.5, 3.5, 0.75, 1.25]);
      const pay = Math.ceil(k * price) + pick(rng, [2, 5, 10]);
      return key(rng, clean(pay - k * price), "shopTripStory", { ...base, k, price: `$${price.toFixed(2)}`, pay: `$${pay}` }, `${pay} − ${k} × ${price.toFixed(2)}`, { prefix: "$", dot: true, places: 2, spread: 2 });
    }
  }
}

// ---------------------------------------------------------------- checking and reasoning

const SENSE: [string, boolean][] = [["dadAge", false], ["tallDoor", true], ["carSpeed", true], ["catWeight", false], ["lunchTime", true], ["classSize", false]];
const MISSING: [string, string][] = [["bags", "howMany"], ["trip", "price"], ["race", "length"]];
const SURPLUS: [string, string][] = [["colour", "red"], ["name", "dog"], ["day", "tuesday"]];
const ERRORS: [string, string][] = [["e1", "slip"], ["e2", "operation"], ["e3", "misread"], ["e4", "slip"], ["e5", "operation"], ["e6", "misread"]];

function check(rng: Rng, l: Level, kind: string): Ask {
  const a = ri(rng, 35, 60);
  const b = ri(rng, 12, 30);
  switch (kind) {
    case "inverse": {
      const c = a + b;
      return pickAsk(rng, `${c} − ${b}`, [`${c} + ${b}`, `${a} − ${b}`, `${c} + ${a}`], "inverseWhich", { eq: `${a} + ${b} = ${c}` });
    }
    case "spotWrong": {
      const seen = new Set<string>();
      const lines: { text: string; bad: boolean }[] = [];
      while (lines.length < 4) {
        const x = ri(rng, 10, 50);
        const y = ri(rng, 5, 30);
        const bad = lines.length === 2;
        const text2 = `${x} + ${y} = ${x + y + (bad ? pick(rng, [1, 10, -1, -10]) : 0)}`;
        if (seen.has(text2)) continue;
        seen.add(text2);
        lines.push({ text: text2, bad });
      }
      const wrong = lines.find((l2) => l2.bad)!.text;
      return pickAsk(rng, wrong, lines.filter((l2) => !l2.bad).map((l2) => l2.text), "spotWrongLine", {});
    }
    case "sense": {
      const [s, ok] = pick(rng, SENSE);
      return yesNo(rng, ok, "makesSense", { $s: `ps.sv.${s}` });
    }
    case "missingInfo": {
      const [s, need] = pick(rng, MISSING);
      return pickAsk(rng, `§ps.need.${need}`, MISSING.filter(([, n]) => n !== need).map(([, n]) => `§ps.need.${n}`).concat("§ps.need.nothing"), "whatMissing", { $s: `ps.mi.${s}` });
    }
    case "surplusInfo": {
      const [s, extra] = pick(rng, SURPLUS);
      return pickAsk(rng, `§ps.extra.${extra}`, SURPLUS.filter(([, e]) => e !== extra).map(([, e]) => `§ps.extra.${e}`).concat("§ps.extra.none"), "whatExtra", { $s: `ps.su.${s}` });
    }
    case "explain":
      return pickAsk(rng, "§ps.exm.steps", ["§ps.exm.answer", "§ps.exm.guess", "§ps.exm.skip"], "explainMethod", {});
    case "flawed": {
      const x = ri(rng, 21, 58);
      const y = ri(rng, 21, 38);
      const tens = (Math.floor(x / 10) + Math.floor(y / 10)) * 10;
      const ones = (x % 10) + (y % 10);
      const slipLine = rng() < 0.5 ? 2 : 3;
      const lines = [`${Math.floor(x / 10) * 10} + ${Math.floor(y / 10) * 10} = ${tens}`, `${x % 10} + ${y % 10} = ${slipLine === 2 ? ones + 1 : ones}`, `${tens} + ${slipLine === 2 ? ones + 1 : ones} = ${slipLine === 3 ? tens + ones + 10 : tens + ones + (slipLine === 2 ? 1 : 0)}`];
      return pickAsk(rng, `${slipLine}`, ["1", "2", "3"].filter((n) => n !== `${slipLine}`), "flawedLine", { x, y }, text(lines.map((s, i) => `${i + 1}. ${s}`).join("\n")));
    }
    case "errorSort": {
      const chosen = shuffle(rng, ERRORS).slice(0, byTier(l.tier, 4, 5, 6));
      return sortRound(chosen.map(([e]) => ({ id: e, label: `§ps.es.${e}` })), [{ id: "slip", label: "§ps.er.slip", icon: "✏️" }, { id: "operation", label: "§ps.er.operation", icon: "➗" }, { id: "misread", label: "§ps.er.misread", icon: "👀" }], (id) => ERRORS.find(([e]) => e === id)![1], "errorSort");
    }
    case "calcKeys": {
      const p = ri(rng, 2, 6);
      const q = ri(rng, 2, 6);
      const r = ri(rng, 2, 5);
      const typed = p + q * r;
      const right = (p + q) * r;
      return pickAsk(rng, "§ps.calc.brackets", ["§ps.calc.plus", "§ps.calc.point", "§ps.calc.clear"], "calcDetective", { expr: `(${p} + ${q}) × ${r}`, shown: typed, right });
    }
    case "whenCalc": {
      const easy = rng() < 0.5;
      const expr = easy ? `${ri(rng, 2, 9)}0 + ${ri(rng, 2, 9)}0` : `${ri(rng, 2000, 9000)} × ${ri(rng, 31, 97)}`;
      return yesNo(rng, !easy, "useCalc", { expr });
    }
    default: {
      const p = ri(rng, 12, 48);
      const q = ri(rng, 12, 48);
      const exact = p * q;
      const round = Math.round(p / 10) * 10 * (Math.round(q / 10) * 10);
      const label = (n: number): string => String(n);
      const wrongs = distinct(label(round), [exact * 10, Math.round(exact / 10), round * 10, round / 10, exact + 100].map(label), 3, (k) => label(round + k * 7));
      return pickAsk(rng, label(round), wrongs, "reasonableAnswer", { p, q });
    }
  }
}

// ---------------------------------------------------------------- combinations

const TOPS = ["👕", "🧥", "👚"];
const BOTTOMS = ["👖", "🩳", "👗"];

function combo(rng: Rng, l: Level, kind: string): Ask {
  const nt = byTier(l.tier, 2, 2, 3);
  const nb = byTier(l.tier, 2, 3, 3);
  const tops = TOPS.slice(0, nt);
  const bottoms = BOTTOMS.slice(0, nb);
  const all = tops.flatMap((t) => bottoms.map((b) => `${t}${b}`));
  switch (kind) {
    case "count":
      return key(rng, nt * nb, "comboCount", { a: nt, b: nb }, `${nt} × ${nb}`, { spread: 2 });
    case "list": {
      const answer = all.join(" ");
      const wrong = [all.slice(0, -1).join(" "), [...all.slice(0, -1), all[0]!].join(" "), [...all, all[0]!].join(" ")].filter((s) => s !== answer);
      return pickAsk(rng, answer, wrong, "comboList", { a: tops.join(""), b: bottoms.join("") });
    }
    default: {
      const missing = pick(rng, all);
      return pickAsk(rng, missing, shuffle(rng, all.filter((s) => s !== missing)).slice(0, 3), "comboMissing", { list: all.filter((s) => s !== missing).join(" ") });
    }
  }
}

// ---------------------------------------------------------------- claims, counterexamples and proof

const AST: [string, string][] = [["evenPlusOdd", "always"], ["timesBigger", "sometimes"], ["primeEven", "never"], ["squareEven", "sometimes"], ["doubleBigger", "sometimes"], ["oddOddOdd", "never"], ["evenEvenEven", "always"], ["endsIn5", "sometimes"]];
const COUNTER: [string, number, number[]][] = [["allOddPrime", 9, [3, 5, 7]], ["allEvenFour", 6, [4, 8, 12]], ["allPrimesOdd", 2, [3, 5, 7]], ["squareBigger", 1, [2, 3, 4]], ["allSquaresEven", 9, [4, 16, 36]]];
const EVIDENCE: [string, boolean][] = [["oneTest", false], ["manyTests", true], ["sameKind", false], ["varied", true], ["biggest", false], ["proof", true]];
const PROOF: [string, string][] = [["pairs", "evenSum"], ["oddPair", "oddOddEven"], ["rows", "squareRect"], ["stairs", "sumOdd"]];
const LETTERS: [string, string][] = [["even", "2n"], ["odd", "2n + 1"], ["consec", "n + (n + 1)"], ["triple", "3n"], ["next", "n + 1"]];

function claim(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "ast": {
      const [s, a] = pick(rng, AST);
      return pickAsk(rng, `§ps.${a}`, ["always", "sometimes", "never"].filter((x) => x !== a).map((x) => `§ps.${x}`), "alwaysQ", { $s: `ps.as.${s}` });
    }
    case "astSort": {
      const chosen = shuffle(rng, AST).slice(0, byTier(l.tier, 4, 5, 6));
      return sortRound(chosen.map(([s]) => ({ id: s, label: `§ps.as.${s}` })), ["always", "sometimes", "never"].map((a) => ({ id: a, label: `§ps.${a}`, icon: a === "always" ? "✅" : a === "never" ? "🚫" : "🤔" })), (id) => AST.find(([s]) => s === id)![1], "alwaysSort");
    }
    case "counter": {
      const [s, c, notC] = pick(rng, COUNTER);
      return pickAsk(rng, String(c), notC.map(String), "counterPick", { $s: `ps.cl.${s}` });
    }
    case "proofPicture": {
      const [s] = pick(rng, PROOF);
      return pickAsk(rng, `§ps.pf.${s}`, PROOF.filter(([x]) => x !== s).map(([x]) => `§ps.pf.${x}`), "proofPicture", { $s: `ps.pfq.${s}` });
    }
    case "proofLetters": {
      const [d, expr] = pick(rng, LETTERS);
      return pickAsk(rng, expr, LETTERS.filter(([x]) => x !== d).map(([, e]) => e).slice(0, 3), "proofLetters", { $d: `ps.lt.${d}` });
    }
    case "evidence": {
      const chosen = shuffle(rng, EVIDENCE).slice(0, byTier(l.tier, 4, 5, 6));
      return sortRound(chosen.map(([e]) => ({ id: e, label: `§ps.ev.${e}` })), [{ id: "enough", label: "§ps.enough", icon: "✅" }, { id: "notEnough", label: "§ps.notEnough", icon: "❓" }], (id) => (EVIDENCE.find(([e]) => e === id)![1] ? "enough" : "notEnough"), "evidenceSort");
    }
    default: {
      const n = ri(rng, 2, 20);
      return key(rng, 3 * (n + 1), "consecutiveSum", { n, m: n + 1, k: n + 2 }, `${n} + ${n + 1} + ${n + 2}`, { spread: 3 });
    }
  }
}

function heuristic(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "backwards": {
      const x = ri(rng, 2, 12);
      const m = ri(rng, 2, 5);
      const a = ri(rng, 1, 9);
      return key(rng, x, "backwardsQ", { m, a, out: m * x - a }, `${m} × ? − ${a} = ${m * x - a}`, { spread: 3 });
    }
    case "simpler": {
      const n = ri(rng, 4, 10);
      return key(rng, (n * (n - 1)) / 2, "handshakes", { n }, `${n} × ${n - 1} ÷ 2`, { spread: 3 });
    }
    case "pattern": {
      const start = ri(rng, 1, 5);
      const seq = Array.from({ length: 5 }, (_, i) => start + (i + 1) * (i + 1));
      return key(rng, start + 36, "patternNext", { list: seq.join(", ") }, `${seq.join(", ")}, ?`, { spread: 4 });
    }
    default: {
      const need = pick(rng, ["price", "howMany", "length"]);
      return pickAsk(rng, `§ps.need.${need}`, ["price", "howMany", "length", "age"].filter((x) => x !== need).slice(0, 3).map((x) => `§ps.need.${x}`), "whatDoWeNeed", { $s: `ps.wn.${need}` });
    }
  }
}

export function rollPuzzleton(spec: PsrSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "early": return early(rng, l, spec.kind);
    case "baskets": return tagBaskets(rng, l);
    case "evenUp": return evenUp(rng, l);
    case "sayTray": return sayTray(rng, l);
    case "showHow": return showHow(rng, l);
    case "partyCups": return partyCups(rng, l);
    case "kitCheck": return kitCheck(rng, l);
    case "bridge": return bridge(rng, l);
    case "wontFit": return wontFit(rng, l);
    case "story": return story(rng, l, spec.kind);
    case "check": return check(rng, l, spec.kind);
    case "combo": return combo(rng, l, spec.kind);
    case "claim": return claim(rng, l, spec.kind);
    case "heuristic": return heuristic(rng, l, spec.kind);
  }
}

void opts;

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollPuzzleton);
