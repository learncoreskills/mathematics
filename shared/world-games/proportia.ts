import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import {
  byTier,
  clean,
  fixed,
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
import { worldGameDefiner } from "./defineGame.js";

// Proportia (decimals, percent, ratio): markets and recipes where everything scales. One generator per family; the
// activity picks the family and its settings, the continent (grade) and tier set how hard the numbers get.

export type RpSpec =
  | {
      world: "rp";
      family: "decimal";
      kind:
        | "point"
        | "pointSort"
        | "value"
        | "mat"
        | "compare"
        | "duel"
        | "order"
        | "line"
        | "between"
        | "round"
        | "snap"
        | "add";
      places?: 1 | 2 | 3;
      ctx?: "money" | "measure" | "plain";
    }
  | {
      world: "rp";
      family: "fdp";
      kind: "fracDec" | "bench" | "match" | "machine" | "order" | "half" | "line";
      den?: 10 | 100;
      money?: boolean;
      to?: "dec" | "pct";
    }
  | {
      world: "rp";
      family: "percent";
      kind:
        | "paint"
        | "squares"
        | "meaning"
        | "of"
        | "blocks"
        | "change"
        | "sale"
        | "whatPct"
        | "whole"
        | "reverse";
    }
  | {
      world: "rp";
      family: "multiplier";
      kind: "match" | "apply" | "chain" | "notBack" | "reverse" | "error";
    }
  | {
      world: "rp";
      family: "ratio";
      kind:
        | "write"
        | "simplify"
        | "share"
        | "share3"
        | "scale"
        | "recipe"
        | "rate"
        | "convert"
        | "onen"
        | "stronger"
        | "kpair"
        | "table"
        | "dirInv"
        | "workers"
        | "trap"
        | "addMult";
      ctx?: "money" | "speed" | "grocery" | "chain";
    };

const D = (n: number): string => String(clean(n));
const money = (n: number): string => `$${fixed(n, 2)}`;
const pad2 = (n: number): string => String(n).padStart(2, "0");
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const uniq = <T>(items: T[]): T[] => [...new Set(items)];

/** `count` distinct strings, `correct` excluded: candidates first, then made-up fillers. */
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

const text = (t: string) => ({ kind: "text", text: t });

// ---------------------------------------------------------------- decimals

interface Dec {
  s: string;
  v: number;
}
const dec = (v: number): Dec => ({ s: D(v), v: clean(v) });

/** Two look-alike decimals (3.45 and 3.5, 2.07 and 2.7, 0.45 and 0.405 ...). */
function decPair(rng: Rng, l: Level, maxPlaces: number, allowEq: boolean): [Dec, Dec] {
  const w = ri(rng, 0, 9);
  const t = ri(rng, 1, 8);
  const h = ri(rng, 1, 9);
  const modes = ["hund", "short", "zero"];
  if (maxPlaces >= 3) modes.push("thou", "thou");
  if (allowEq) modes.push("eq");
  const mode = pick(rng, modes);
  let a: Dec;
  let b: Dec;
  if (mode === "hund") {
    const h2 = h === 9 ? 3 : h + 1;
    a = dec(w + t / 10 + h / 100);
    b = dec(w + t / 10 + h2 / 100);
  } else if (mode === "short") {
    a = dec(w + t / 10 + h / 100);
    b = dec(w + (rng() < 0.5 ? t + 1 : t) / 10);
  } else if (mode === "zero") {
    a = dec(w + h / 100);
    b = dec(w + h / 10);
  } else if (mode === "thou") {
    a = dec(w + t / 10 + h / 100);
    b = dec(w + t / 10 + h / 1000);
  } else {
    a = dec(w + t / 10);
    b = { s: fixed(w + t / 10, 2), v: a.v };
  }
  void l;
  return rng() < 0.5 ? [a, b] : [b, a];
}

function mostPlaces(l: Level, spec?: number): number {
  return spec ?? (l.lv >= 4 && l.tier >= 3 ? 3 : 2);
}

const PLACE = ["ones", "tenths", "hundredths", "thousandths"];

function decimal(rng: Rng, l: Level, kind: string, spec: { places?: number; ctx?: string }): Ask {
  const maxP = mostPlaces(l, spec.places);
  switch (kind) {
    case "point": {
      const isMoney = spec.ctx === "money" || (spec.ctx !== "measure" && rng() < 0.5);
      const whole = ri(rng, 1, byTier(l.tier, 9, 20, 99));
      if (isMoney) {
        const cents = ri(rng, 5, 95);
        const x = `$${whole}.${pad2(cents)}`;
        const askPart = rng() < 0.5;
        const correct = askPart ? pad2(cents) : String(whole);
        const wrong = distinct(
          correct,
          [
            askPart ? String(whole) : pad2(cents),
            String(cents % 10),
            String(Math.floor(cents / 10)),
            `${whole}${pad2(cents)}`,
          ],
          3,
          (k) => String(whole + k),
        );
        return pickAsk(
          rng,
          correct,
          wrong,
          askPart ? "pointCents" : "pointDollars",
          { x },
          text(x),
        );
      }
      const d = ri(rng, 1, 9);
      const unit = pick(rng, ["m", "kg", "L"]);
      const x = `${whole}.${d} ${unit}`;
      const askPart = rng() < 0.5;
      const correct = askPart ? String(d) : String(whole);
      const wrong = distinct(
        correct,
        [askPart ? String(whole) : String(d), `${whole}${d}`, String(whole + 1), String(d + 1)],
        3,
        (k) => String(whole + k + 1),
      );
      return pickAsk(rng, correct, wrong, askPart ? "pointPart" : "pointWhole", { x }, text(x));
    }
    case "pointSort": {
      const digits = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]);
      const wholeN = byTier(l.tier, 1, 2, 2);
      const fracN = byTier(l.tier, 1, 2, 2);
      const w = digits.slice(0, wholeN);
      if (w[0] === 0) w[0] = 9 - ((digits[wholeN] ?? 0) % 9);
      const f = digits.slice(wholeN, wholeN + fracN).filter((d) => !w.includes(d));
      if (f.length === 0) f.push(w.includes(5) ? 6 : 5);
      const x = `${w.join("")}.${f.join("")}`;
      const items = [...w, ...f].map((d) => ({ id: String(d), label: String(d) }));
      return sortRound(
        items,
        [
          { id: "whole", label: "§rp.wholePart", icon: "🧺" },
          { id: "part", label: "§rp.fracPart", icon: "🍰" },
        ],
        (id) => (w.includes(Number(id)) ? "whole" : "part"),
        "pointSort",
        { x },
      );
    }
    case "value": {
      const p = Math.min(maxP, 3);
      const wholeN = l.lv >= 4 ? 2 : 1;
      const ds = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]);
      const wd = ds.slice(0, wholeN);
      if (wd[0] === 0) wd[0] = ds[wholeN + p] === 0 ? 7 : ds[wholeN + p]!;
      const fd = ds.slice(wholeN, wholeN + p).map((d) => d);
      if (fd[p - 1] === 0) fd[p - 1] = wd.includes(8) ? 7 : 8;
      const placeNames = [...(wholeN === 2 ? ["tens"] : []), "ones", ...PLACE.slice(1, p + 1)];
      const all = [...wd, ...fd];
      const i = ri(rng, 0, all.length - 1);
      const label = (d: number, name: string): string => `${d} §rp.${name}`;
      const correct = label(all[i]!, placeNames[i]!);
      const others = ["tens", "ones", "tenths", "hundredths", "thousandths"].filter(
        (n) => n !== placeNames[i],
      );
      const wrong = shuffle(rng, others)
        .slice(0, 3)
        .map((n) => label(all[i]!, n));
      return pickAsk(
        rng,
        correct,
        wrong,
        "decDigitValue",
        { n: `${wd.join("")}.${fd.join("")}`, d: all[i]! },
        text(`${wd.join("")}.${fd.join("")}`),
      );
    }
    case "mat": {
      const o = ri(rng, 1, 9);
      const t = ri(rng, 1, 9);
      const h = ri(rng, 1, 9);
      const th = maxP >= 3 ? ri(rng, 1, 9) : 0;
      const value = o + t / 10 + h / 100 + th / 1000;
      const expr = `${o} §rp.ones  ${t} §rp.tenths  ${h} §rp.hundredths${th ? `  ${th} §rp.thousandths` : ""}`;
      return keypadAsk(rng, clean(value), "decMat", {}, expr, {
        dot: true,
        places: th ? 3 : 2,
        maxLen: 6,
        spread: 4,
      });
    }
    case "compare": {
      const [a, b] = decPair(rng, l, maxP, l.tier >= 2);
      const answer = a.v < b.v ? "<" : a.v > b.v ? ">" : "=";
      return pickAsk(
        rng,
        answer,
        ["<", ">", "="].filter((s) => s !== answer),
        "decSign",
        {},
        text(`${a.s}   ?   ${b.s}`),
      );
    }
    case "duel": {
      const [a, b] = decPair(rng, l, maxP, l.tier >= 3);
      const dir = pick(rng, ["bigger", "smaller"] as const);
      const win = a.v === b.v ? "eq" : (dir === "bigger" ? a.v > b.v : a.v < b.v) ? "a" : "b";
      return {
        game: "duel",
        payload: {
          a: { label: a.s },
          b: { label: b.s },
          ask: dir,
          allowEqual: a.v === b.v || l.tier >= 3,
        },
        correctId: win,
        options: opts(["a", "b", "eq"]),
        prompt: dir === "bigger" ? "decBig" : "decSmall",
        vars: {},
      };
    }
    case "order": {
      const k = byTier(l.tier, 3, 3, 4);
      for (let attempt = 0; attempt < 60; attempt++) {
        const w = ri(rng, 0, 9);
        const t0 = ri(rng, 0, 8);
        const vals: Dec[] = [];
        for (let i = 0; i < k * 3 && vals.length < k; i++) {
          const a = rng() < 0.5 ? t0 : t0 + 1;
          const b = rng() < 0.7 ? ri(rng, 0, 9) : 0;
          const c = maxP >= 3 && rng() < 0.5 ? ri(rng, 1, 9) : 0;
          const d = dec(w + a / 10 + b / 100 + c / 1000);
          if (!vals.some((x) => x.v === d.v)) vals.push(d);
        }
        if (vals.length < k) continue;
        const sorted = [...vals].sort((x, y) => x.v - y.v);
        const labels = vals.map((x) => x.s);
        const asc = rng() < 0.7;
        const ordered = asc ? sorted : [...sorted].reverse();
        return {
          game: "order",
          payload: { items: opts(shuffle(rng, labels)), dir: asc ? "asc" : "desc" },
          correctId: ordered.map((x) => x.s).join(","),
          options: opts([
            ordered.map((x) => x.s).join(","),
            [...ordered]
              .reverse()
              .map((x) => x.s)
              .join(","),
            [...ordered.slice(1), ordered[0]!].map((x) => x.s).join(","),
          ]),
          prompt: asc ? "decOrderAsc" : "decOrderDesc",
          vars: {},
        };
      }
      return decimal(rng, l, "compare", spec);
    }
    case "line": {
      const zoom = maxP >= 2 && l.lv >= 4 && l.tier >= 2 && rng() < 0.6;
      const base = zoom ? ri(rng, 0, 8) + ri(rng, 1, 8) / 10 : ri(rng, 0, 8);
      const step = zoom ? 0.01 : 0.1;
      const p = zoom ? 2 : 1;
      const ticks = Array.from({ length: 11 }, (_, i) => clean(base + i * step));
      const label = (v: number): string => fixed(v, p);
      const idx = ri(rng, 1, 9);
      return {
        game: "hop",
        payload: { ticks: ticks.map((v) => ({ id: label(v), label: label(v) })), start: 0 },
        correctId: label(ticks[idx]!),
        options: opts([label(ticks[idx]!), label(ticks[idx - 1]!), label(ticks[idx + 1]!)]),
        prompt: "decHop",
        vars: { n: label(ticks[idx]!) },
      };
    }
    case "between": {
      const p = maxP >= 3 ? 3 : 2;
      const unit = 10 ** -(p - 1);
      const lo = clean(ri(rng, 1, 80) * unit);
      const hi = clean(lo + unit);
      const answer = clean(lo + unit / 2);
      const places = p;
      const base = keypadAsk(
        rng,
        answer,
        "decBetween",
        { lo: fixed(lo, p - 1), hi: fixed(hi, p - 1) },
        `${fixed(lo, p - 1)} < ? < ${fixed(hi, p - 1)}`,
        { dot: true, places, maxLen: 7, spread: 3 },
      );
      const decoys = [lo, hi, clean(hi + unit), clean(Math.max(0, lo - unit))].map((v) =>
        fixed(v, places),
      );
      return {
        ...base,
        options: opts(
          shuffle(rng, [
            fixed(answer, places),
            ...uniq(decoys)
              .filter((d) => d !== fixed(answer, places))
              .slice(0, 3),
          ]),
        ),
        rule: { kind: "between", lo, hi },
      };
    }
    case "round": {
      const isMoney = spec.ctx === "money";
      const whole = ri(rng, 1, byTier(l.tier, 9, 30, 99));
      const frac = l.lv <= 3 ? ri(rng, 1, 9) / 10 : ri(rng, 1, 99) / 100;
      const v = clean(whole + frac);
      const answer = Math.round(v);
      const wrong = distinct(
        String(answer),
        [
          String(Math.floor(v) === answer ? answer + 1 : answer - 1),
          String(answer + 1),
          String(answer - 1),
          String(Math.floor(v)),
          String(Math.ceil(v)),
        ],
        3,
        (k) => String(answer + k + 1),
      );
      const show = (s: string | number): string => (isMoney ? `$${s}` : String(s));
      return pickAsk(
        rng,
        show(answer),
        wrong.map(show),
        isMoney ? "decRoundMoney" : "decRound",
        { x: isMoney ? money(v) : D(v) },
        text(isMoney ? money(v) : D(v)),
        String,
      );
    }
    case "snap": {
      const whole = ri(rng, 1, 9);
      const frac = ri(rng, 1, 9) / 10;
      const v = clean(whole + frac);
      const answer = Math.round(v);
      const ticks = [whole - 1, whole, whole + 1, whole + 2].filter((x) => x >= 0);
      return {
        game: "hop",
        payload: {
          ticks: ticks.map((x) => ({ id: String(x), label: String(x) })),
          start: ticks.indexOf(whole),
        },
        correctId: String(answer),
        options: opts(ticks.map(String)),
        prompt: "decSnap",
        vars: { n: D(v) },
      };
    }
    default: {
      // add
      const p = spec.ctx === "money" ? 2 : Math.min(maxP, l.lv <= 3 ? 1 : 2);
      const unitScale = 10 ** p;
      const hi = byTier(l.tier, 9, 30, 99);
      const a = ri(rng, 2, hi * unitScale) / unitScale;
      const bMax = Math.max(1, Math.floor(a * unitScale));
      const plus = rng() < 0.5;
      const b = (plus ? ri(rng, 1, hi * unitScale) : ri(rng, 1, bMax)) / unitScale;
      const answer = clean(plus ? a + b : a - b);
      const isMoney = spec.ctx === "money" || (spec.ctx === undefined && p === 2 && rng() < 0.5);
      const unit = spec.ctx === "measure" || (!isMoney && spec.ctx === undefined) ? "m" : "";
      const sh = (v: number): string =>
        isMoney ? money(v) : unit ? `${fixed(v, p)} ${unit}` : fixed(v, p);
      const expr = `${sh(a)} ${plus ? "+" : "−"} ${sh(b)}`;
      return keypadAsk(rng, answer, "decAdd", {}, expr, {
        dot: true,
        places: p,
        maxLen: 8,
        spread: 4,
        ...(isMoney ? { prefix: "$" } : unit ? { suffix: unit } : {}),
      });
    }
  }
}

// ---------------------------------------------------------------- fractions, decimals, percent

interface Row {
  f: string;
  d: string;
  p: string;
}
const ROWS: Row[] = [
  { f: "1/2", d: "0.5", p: "50%" },
  { f: "1/4", d: "0.25", p: "25%" },
  { f: "3/4", d: "0.75", p: "75%" },
  { f: "1/5", d: "0.2", p: "20%" },
  { f: "2/5", d: "0.4", p: "40%" },
  { f: "3/5", d: "0.6", p: "60%" },
  { f: "4/5", d: "0.8", p: "80%" },
  { f: "1/10", d: "0.1", p: "10%" },
  { f: "3/10", d: "0.3", p: "30%" },
  { f: "7/10", d: "0.7", p: "70%" },
  { f: "9/10", d: "0.9", p: "90%" },
  { f: "1/20", d: "0.05", p: "5%" },
  { f: "3/20", d: "0.15", p: "15%" },
  { f: "7/20", d: "0.35", p: "35%" },
  { f: "9/20", d: "0.45", p: "45%" },
  { f: "1/8", d: "0.125", p: "12.5%" },
  { f: "3/8", d: "0.375", p: "37.5%" },
  { f: "5/8", d: "0.625", p: "62.5%" },
  { f: "7/8", d: "0.875", p: "87.5%" },
  { f: "1/25", d: "0.04", p: "4%" },
  { f: "3/25", d: "0.12", p: "12%" },
  { f: "7/25", d: "0.28", p: "28%" },
  { f: "9/25", d: "0.36", p: "36%" },
];
const EASY = ROWS.slice(0, 11);
const FORMS = ["f", "d", "p"] as const;

function fdp(
  rng: Rng,
  l: Level,
  kind: string,
  spec: { den?: number; money?: boolean; to?: string },
): Ask {
  switch (kind) {
    case "fracDec": {
      const den = spec.den ?? pick(rng, [10, 100]);
      const n = den === 10 ? ri(rng, 1, 9) : ri(rng, 1, byTier(l.tier, 9, 49, 99));
      const answer = D(n / den);
      const wrong = distinct(
        answer,
        [
          D(n / (den === 10 ? 100 : 10)),
          D(n / den + (den === 10 ? 0.01 : 0.1)),
          String(n),
          D(1 - n / den),
        ],
        3,
        (k) => D(n / den + k * (den === 10 ? 0.1 : 0.01)),
      );
      return pickAsk(rng, answer, wrong, "fracToDec", { f: `${n}/${den}` }, text(`${n}/${den}`));
    }
    case "bench": {
      const row = pick(rng, ROWS.slice(0, 3));
      const pool = ["0.5", "0.25", "0.75", "0.2", "0.4", "0.1", "0.3", "1.5", "0.34"];
      const label = (x: string): string => (spec.money === true ? `$${fixed(Number(x), 2)}` : x);
      return pickAsk(
        rng,
        label(row.d),
        distinct(row.d, pool, 3, () => "0.6").map(label),
        spec.money === true ? "benchMoney" : "benchDec",
        { f: row.f },
        text(row.f),
      );
    }
    case "match": {
      const rows =
        l.lv <= 4
          ? l.tier >= 3
            ? ROWS.slice(0, 15)
            : EASY
          : l.tier >= 2
            ? ROWS
            : ROWS.slice(0, 15);
      const row = pick(rng, rows);
      const from = pick(rng, FORMS);
      const to = pick(
        rng,
        FORMS.filter((x) => x !== from),
      );
      const answer = row[to];
      const wrongRows = shuffle(
        rng,
        rows.filter((r) => r !== row && r[to] !== answer),
      ).slice(0, 3);
      const key = `match${from.toUpperCase()}`;
      return pickAsk(
        rng,
        answer,
        wrongRows.map((r) => r[to]),
        key,
        { x: row[from], $to: `rp.form.${to}` },
        text(row[from]),
      );
    }
    case "machine": {
      const row = pick(rng, l.tier >= 2 ? ROWS.slice(11) : ROWS.slice(0, 15));
      const toPct = spec.to === "pct" || (spec.to === undefined && rng() < 0.5);
      if (toPct) {
        const v = Number(row.p.replace("%", ""));
        return keypadAsk(rng, v, "machinePct", { f: row.f }, `${row.f} → ?`, {
          dot: true,
          places: Number.isInteger(v) ? 0 : 1,
          suffix: "%",
          maxLen: 5,
          spread: 3,
        });
      }
      return keypadAsk(rng, Number(row.d), "machineDec", { f: row.f }, `${row.f} → ?`, {
        dot: true,
        places: row.d.split(".")[1]!.length,
        maxLen: 6,
        spread: 3,
      });
    }
    case "order": {
      for (let attempt = 0; attempt < 80; attempt++) {
        const k = byTier(l.tier, 3, 3, 4);
        const vals: number[] = [];
        while (vals.length < k) {
          const v = ri(rng, 4, 19) * 5;
          if (!vals.some((x) => Math.abs(x - v) < 4)) vals.push(v);
        }
        const forms = vals.map((v) => {
          const options = [`${v}%`, D(v / 100)];
          const fr = [2, 4, 5, 8, 10, 20, 25].find(
            (d) => Number.isInteger((v / 100) * d) && d <= 25 && gcd((v / 100) * d, d) === 1,
          );
          if (fr !== undefined) options.push(`${(v / 100) * fr}/${fr}`);
          return pick(rng, options);
        });
        if (new Set(forms).size < k) continue;
        const order = vals.map((v, i) => ({ v, s: forms[i]! })).sort((a, b) => a.v - b.v);
        const asc = rng() < 0.75;
        const o = asc ? order : [...order].reverse();
        return {
          game: "order",
          payload: { items: opts(shuffle(rng, forms)), dir: asc ? "asc" : "desc" },
          correctId: o.map((x) => x.s).join(","),
          options: opts([
            o.map((x) => x.s).join(","),
            [...o]
              .reverse()
              .map((x) => x.s)
              .join(","),
            [...o.slice(1), o[0]!].map((x) => x.s).join(","),
          ]),
          prompt: asc ? "fdpOrderAsc" : "fdpOrderDesc",
          vars: {},
        };
      }
      return fdp(rng, l, "match", spec);
    }
    case "half": {
      const halves = shuffle(rng, ["1/2", "0.5", "50%", "2/4", "5/10", "0.50", "25/50"]).slice(
        0,
        2,
      );
      const notHalf = shuffle(
        rng,
        l.tier >= 2
          ? ["0.05", "5%", "1/20", "0.55", "45%", "1/3", "0.2", "3/4", "0.25", "60%"]
          : ["0.25", "75%", "1/4", "0.8", "10%", "3/4"],
      ).slice(0, 3);
      const items = shuffle(rng, [...halves, ...notHalf]).map((s) => ({ id: s, label: s }));
      return sortRound(
        items,
        [
          { id: "half", label: "§rp.isHalf", icon: "🍰" },
          { id: "not", label: "§rp.notHalf", icon: "❌" },
        ],
        (id) => (halves.includes(id) ? "half" : "not"),
        "fdpHalf",
      );
    }
    default: {
      // line
      const quarters = l.tier <= 1;
      const step = quarters ? 25 : 10;
      const ticks = Array.from({ length: 100 / step + 1 }, (_, i) => `${i * step}%`);
      const pool = ROWS.filter(
        (r) => Number(r.p.replace("%", "")) % step === 0 && r.p !== "0%" && r.p !== "100%",
      );
      const row = pick(rng, pool);
      const form = pick(rng, quarters ? (["f", "d"] as const) : FORMS.filter((x) => x !== "p"));
      const near = ticks.indexOf(row.p);
      return {
        game: "hop",
        payload: { ticks: ticks.map((t) => ({ id: t, label: t })), start: 0 },
        correctId: row.p,
        options: opts(
          distinct(
            row.p,
            [ticks[near - 1]!, ticks[near + 1]!].filter(Boolean),
            2,
            () => "0%",
          ).concat(row.p),
        ),
        prompt: "pctLine",
        vars: { x: row[form] },
      };
    }
  }
}

// ---------------------------------------------------------------- percent

const NICE_BASE = [20, 40, 50, 60, 80, 100, 120, 150, 200, 240, 300];

function percent(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "paint": {
      const n = pick(rng, [5, 10, 12, 20, 25, 30, 35, 40, 45, 50, 60, 64, 75, 80, 90, 37, 48, 72]);
      return keypadAsk(rng, n, "gridPercent", { n }, `${n} / 100 → ?`, {
        suffix: "%",
        maxLen: 3,
        spread: 5,
      });
    }
    case "squares": {
      const p = pick(rng, [5, 10, 20, 25, 30, 40, 50, 60, 75, 80, 90, 15, 35]);
      return keypadAsk(rng, p, "gridSquares", { p }, `${p}% → ? / 100`, { maxLen: 3, spread: 5 });
    }
    case "meaning": {
      const n = pick(rng, [7, 12, 25, 33, 40, 50, 64, 75, 88, 9]);
      const answer = `${n}%`;
      return pickAsk(
        rng,
        answer,
        distinct(
          answer,
          [`${100 - n}%`, `${n / 10}%`, `${n * 10}%`, `${n + 10}%`],
          3,
          (k) => `${n + k * 3}%`,
        ),
        "gridMeaning",
        { n },
        text(`${n} / 100`),
      );
    }
    case "of": {
      const ps = byTier(
        l.tier,
        [10, 50, 25, 20],
        [5, 10, 15, 20, 25, 30, 40, 75],
        [5, 12, 15, 35, 45, 60, 65, 85],
      );
      for (let a = 0; a < 80; a++) {
        const p = pick(rng, ps);
        const base = pick(rng, NICE_BASE);
        const v = (p * base) / 100;
        if (Number.isInteger(v))
          return keypadAsk(rng, v, "pctOf", { p, n: base }, `${p}% × ${base}`, {
            maxLen: 5,
            spread: 4,
          });
      }
      return keypadAsk(rng, 15, "pctOf", { p: 10, n: 150 }, "10% × 150", { maxLen: 5, spread: 4 });
    }
    case "blocks": {
      const p = pick(rng, [15, 35, 45, 65, 85, 25, 75, 55]);
      const base = pick(rng, [40, 60, 80, 120, 200]);
      const tens = Math.floor(p / 10) * 10;
      const rest = p - tens;
      const label = (a: number, b: number): string =>
        a === 0 || b === 0 ? `${a + b}%` : `${a}% + ${b}%`;
      const correct = label(tens, rest);
      const wrong = distinct(
        correct,
        [
          label(tens - 10, rest),
          label(tens, rest + 5),
          label(tens + 10, rest),
          label(tens, rest - 5 || 10),
        ],
        3,
        (k) => label(tens + k * 5, rest),
      );
      return pickAsk(rng, correct, wrong, "pctBlocks", { p, n: base }, text(`${p}% × ${base}`));
    }
    case "change":
    case "sale": {
      const up = kind === "change" && rng() < 0.4;
      for (let a = 0; a < 80; a++) {
        const p = pick(
          rng,
          byTier(l.tier, [10, 20, 25, 50], [5, 10, 15, 20, 25, 30, 40], [5, 15, 35, 45, 60, 75]),
        );
        const base = pick(rng, [20, 40, 60, 80, 100, 120, 200]);
        const delta = (p * base) / 100;
        if (Number.isInteger(delta))
          return keypadAsk(
            rng,
            up ? base + delta : base - delta,
            up ? "pctUp" : "pctDown",
            { p, n: kind === "sale" ? `$${base}` : base },
            `${up ? "+" : "−"}${p}%  ${kind === "sale" ? `$${base}` : base}`,
            { maxLen: 5, spread: 6, ...(kind === "sale" ? { prefix: "$" } : {}) },
          );
      }
      return keypadAsk(rng, 30, "pctDown", { p: 25, n: 40 }, "−25%  40", { maxLen: 5, spread: 6 });
    }
    case "whatPct": {
      const pcts = byTier(
        l.tier,
        [10, 20, 25, 50, 75],
        [5, 10, 20, 25, 40, 60, 75],
        [8, 12, 15, 35, 45, 85],
      );
      for (let a = 0; a < 80; a++) {
        const p = pick(rng, pcts);
        const total = pick(rng, [20, 40, 48, 50, 60, 80, 100, 120, 200]);
        const part = (p * total) / 100;
        if (Number.isInteger(part) && part > 0)
          return keypadAsk(rng, p, "pctWhat", { a: part, b: total }, `${part} / ${total} → ?`, {
            suffix: "%",
            maxLen: 3,
            spread: 5,
          });
      }
      return keypadAsk(rng, 25, "pctWhat", { a: 12, b: 48 }, "12 / 48 → ?", {
        suffix: "%",
        maxLen: 3,
        spread: 5,
      });
    }
    case "whole": {
      for (let a = 0; a < 80; a++) {
        const p = pick(
          rng,
          byTier(l.tier, [10, 20, 25, 50], [10, 20, 25, 30, 40, 60, 75], [5, 15, 35, 45, 12]),
        );
        const whole = pick(rng, NICE_BASE);
        const part = (p * whole) / 100;
        if (Number.isInteger(part))
          return keypadAsk(rng, whole, "pctWhole", { a: part, p }, `${p}% × ? = ${part}`, {
            maxLen: 5,
            spread: 20,
          });
      }
      return keypadAsk(rng, 150, "pctWhole", { a: 45, p: 30 }, "30% × ? = 45", {
        maxLen: 5,
        spread: 20,
      });
    }
    default: {
      // reverse (sale price back to the original)
      for (let a = 0; a < 80; a++) {
        const p = pick(rng, [10, 20, 25, 30, 40, 50]);
        const orig = pick(rng, [20, 40, 50, 60, 80, 100, 120, 150, 200]);
        const now = (orig * (100 - p)) / 100;
        if (Number.isInteger(now))
          return keypadAsk(rng, orig, "pctReverse", { p, n: `$${now}` }, `−${p}% → $${now}`, {
            prefix: "$",
            maxLen: 5,
            spread: 15,
          });
      }
      return keypadAsk(rng, 60, "pctReverse", { p: 20, n: "$48" }, "−20% → $48", {
        prefix: "$",
        maxLen: 5,
        spread: 15,
      });
    }
  }
}

// ---------------------------------------------------------------- multipliers

function multiplier(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "match": {
      const p = pick(rng, [5, 10, 15, 20, 25, 30, 40, 50, 75]);
      const up = rng() < 0.5;
      const m = up ? 1 + p / 100 : 1 - p / 100;
      if (rng() < 0.5) {
        const wrong = distinct(
          D(m),
          [D(p / 100), D(up ? 1 - p / 100 : 1 + p / 100), D(1 + p / 10), D(m * 10)],
          3,
          (k) => D(m + k * 0.1),
        );
        return pickAsk(
          rng,
          `×${D(m)}`,
          wrong.map((s) => `×${s}`),
          up ? "multUp" : "multDown",
          { p },
        );
      }
      const label = (v: number, upv: boolean): string => `${upv ? "+" : "−"}${v}%`;
      const wrong = distinct(
        label(p, up),
        [label(p, !up), label(p * 10, up), label(100 - p, up), label(p + 10, up)],
        3,
        (k) => label(p + k * 5, up),
      );
      return pickAsk(rng, label(p, up), wrong, "multWhich", { m: D(m) }, text(`×${D(m)}`));
    }
    case "apply": {
      for (let a = 0; a < 80; a++) {
        const p = pick(
          rng,
          byTier(l.tier, [110, 120, 150, 200], [105, 115, 125, 130, 175], [60, 85, 90, 140, 160]),
        );
        const base = pick(rng, [20, 40, 60, 80, 100, 200]);
        const v = (p * base) / 100;
        if (Number.isInteger(v))
          return keypadAsk(
            rng,
            v,
            "multApply",
            { p, n: base },
            `${p}% × ${base} = ×${D(p / 100)} × ${base}`,
            { maxLen: 5, spread: 8 },
          );
      }
      return keypadAsk(rng, 52, "multApply", { p: 130, n: 40 }, "130% × 40", {
        maxLen: 5,
        spread: 8,
      });
    }
    case "chain": {
      const a = pick(rng, [10, 20, 30]);
      const b = pick(rng, [-20, -10, 10, 20, 30]);
      const m = clean((1 + a / 100) * (1 + b / 100));
      return keypadAsk(
        rng,
        m,
        "multChain",
        { a, b: Math.abs(b), $dir: b > 0 ? "rp.rise" : "rp.fall" },
        `${D(1 + a / 100)} × ${D(1 + b / 100)} = ?`,
        { dot: true, places: 2, maxLen: 5, spread: 3 },
      );
    }
    case "notBack": {
      const pairs: [number, number][] = [
        [10, -10],
        [20, -20],
        [50, -50],
        [25, -25],
        [-20, 25],
        [100, -50],
        [-50, 100],
        [30, -20],
        [20, -10],
        [-10, 20],
        [25, -20],
      ];
      const [a, b] = pick(rng, pairs);
      const end = (1 + a / 100) * (1 + b / 100);
      const answer = Math.abs(end - 1) < 1e-9 ? "§rp.same" : end < 1 ? "§rp.less" : "§rp.more";
      const w = (v: number): string => `${v > 0 ? "+" : "−"}${Math.abs(v)}%`;
      return pickAsk(
        rng,
        answer,
        ["§rp.same", "§rp.less", "§rp.more"].filter((s) => s !== answer),
        "multNotBack",
        { a: w(a), b: w(b) },
      );
    }
    case "reverse": {
      for (let a = 0; a < 80; a++) {
        const p = pick(rng, [10, 20, 25, 30, 40, 50]);
        const up = rng() < 0.3;
        const orig = pick(rng, [20, 40, 50, 60, 80, 100, 120, 150, 200]);
        const now = (orig * (up ? 100 + p : 100 - p)) / 100;
        if (Number.isInteger(now))
          return keypadAsk(
            rng,
            orig,
            up ? "multReverseUp" : "multReverseDown",
            { p, n: now },
            `×${D(up ? 1 + p / 100 : 1 - p / 100)} → ${now}`,
            { maxLen: 5, spread: 15 },
          );
      }
      return keypadAsk(rng, 60, "multReverseDown", { p: 20, n: 48 }, "×0.8 → 48", {
        maxLen: 5,
        spread: 15,
      });
    }
    default: {
      // percent error
      for (let a = 0; a < 80; a++) {
        const actual = pick(rng, [20, 25, 40, 50, 80, 100, 200]);
        const e = pick(
          rng,
          byTier(l.tier, [10, 20, 25, 50], [2, 4, 5, 10, 20, 25], [4, 8, 12, 15, 30]),
        );
        const diff = (actual * e) / 100;
        if (Number.isInteger(diff) && diff > 0) {
          const guess = rng() < 0.5 ? actual - diff : actual + diff;
          return keypadAsk(
            rng,
            e,
            "multError",
            { g: guess, a: actual },
            `|${guess} − ${actual}| / ${actual} = ?`,
            { suffix: "%", maxLen: 3, spread: 5 },
          );
        }
      }
      return keypadAsk(rng, 10, "multError", { g: 45, a: 50 }, "|45 − 50| / 50 = ?", {
        suffix: "%",
        maxLen: 3,
        spread: 5,
      });
    }
  }
}

// ---------------------------------------------------------------- ratio

const COLOURS: [string, string][] = [
  ["§rp.c.red", "§rp.c.blue"],
  ["§rp.c.red", "§rp.c.green"],
  ["§rp.c.yellow", "§rp.c.blue"],
  ["§rp.c.green", "§rp.c.white"],
];
const SCENARIOS = {
  direct: ["buyApples", "walkSteady", "pagesRead", "petrol", "wages"],
  inverse: ["workersDig", "speedTime", "pizzaFriends", "pumpsFill", "busesTrip"],
};
const SORT_ADD = ["twoYears", "sameGap", "extraCoin", "bothGrow3", "moreTiles"];
const SORT_MUL = ["doubleRecipe", "threeTimes", "halfPlan", "sameRate", "scaleMap"];

function ratio(rng: Rng, l: Level, kind: string, ctx: string | undefined): Ask {
  switch (kind) {
    case "write": {
      const [c1, c2] = pick(rng, COLOURS);
      const a = ri(rng, 1, byTier(l.tier, 6, 9, 12));
      const b = ri(rng, 1, byTier(l.tier, 6, 9, 12));
      const answer = `${a}:${b}`;
      const wrong = distinct(
        answer,
        [`${b}:${a}`, `${a}:${a + b}`, `${a + b}:${b}`, `${a}:${Math.abs(a - b) || a + 2}`],
        3,
        (k) => `${a + k}:${b}`,
      );
      return pickAsk(rng, answer, wrong, "ratioWrite", {
        a,
        b,
        $c1: c1.slice(1),
        $c2: c2.slice(1),
      });
    }
    case "simplify": {
      const g = pick(rng, [2, 3, 4, 5, 6]);
      const pairs = [
        [1, 2],
        [1, 3],
        [2, 3],
        [3, 4],
        [1, 4],
        [2, 5],
        [3, 5],
        [4, 5],
        [3, 2],
        [5, 2],
        [5, 3],
      ];
      const [x, y] = pick(rng, pairs);
      const answer = `${x}:${y}`;
      const big = `${x! * g}:${y! * g}`;
      const wrong = distinct(
        answer,
        [big, `${y}:${x}`, `${x! * g}:${y}`, `${x}:${y! * g}`],
        3,
        (k) => `${x! + k}:${y}`,
      );
      return pickAsk(rng, answer, wrong, "ratioSimplify", { r: big });
    }
    case "share": {
      const [a, b] = pick(rng, [
        [1, 1],
        [3, 1],
        [2, 1],
        [1, 3],
        [2, 3],
        [3, 2],
        [4, 1],
        [3, 5],
        [1, 2],
      ]) as [number, number];
      const k = ri(rng, 2, byTier(l.tier, 6, 10, 20));
      const total = (a + b) * k;
      const first = rng() < 0.5;
      const part = first ? a * k : b * k;
      const money = ctx === "money";
      return keypadAsk(
        rng,
        part,
        money ? "ratioSharePrize" : "ratioShare",
        { a, b, n: money ? `$${total}` : total, $which: first ? "rp.first" : "rp.second" },
        `${total} → ${a}:${b}`,
        { maxLen: 5, spread: k, ...(money ? { prefix: "$" } : {}) },
      );
    }
    case "share3": {
      const parts = pick(rng, [
        [2, 3, 5],
        [1, 2, 3],
        [1, 1, 2],
        [2, 2, 1],
        [3, 4, 5],
        [1, 3, 6],
        [1, 4, 5],
      ]) as [number, number, number];
      const sum = parts[0] + parts[1] + parts[2];
      const k = ri(rng, 2, byTier(l.tier, 6, 10, 15));
      const i = ri(rng, 0, 2);
      return keypadAsk(
        rng,
        parts[i]! * k,
        "ratioShare3",
        { a: parts[0], b: parts[1], c: parts[2], n: sum * k, $which: `rp.nth.${i}` },
        `${sum * k} → ${parts.join(":")}`,
        { maxLen: 5, spread: k },
      );
    }
    case "scale":
    case "recipe": {
      const a = ri(rng, 2, 6);
      const unit = ri(rng, 2, byTier(l.tier, 6, 9, 15));
      const b = a + ri(rng, 1, 6);
      if (kind === "recipe")
        return keypadAsk(
          rng,
          unit * b,
          "ratioRecipe",
          { a, x: unit * a, b },
          `${a} → ${unit * a}   ${b} → ?`,
          { maxLen: 5, spread: unit },
        );
      return keypadAsk(
        rng,
        unit * b,
        "ratioScale",
        { a, cost: `$${unit * a}`, b },
        `${a} → $${unit * a}   ${b} → ?`,
        { prefix: "$", maxLen: 5, spread: unit },
      );
    }
    case "rate": {
      const rate = ri(rng, 2, byTier(l.tier, 10, 15, 25));
      const t = ri(rng, 2, 8);
      if (ctx === "grocery") {
        const k = ri(rng, 2, 6);
        const unit = ri(rng, 2, 9);
        return keypadAsk(
          rng,
          unit,
          "rateGrocery",
          { cost: `$${unit * k}`, k },
          `$${unit * k} / ${k} kg`,
          { prefix: "$", maxLen: 4, spread: 2 },
        );
      }
      const dist = rate * t;
      if (rng() < 0.5)
        return keypadAsk(rng, rate, "rateSpeed", { d: dist, t }, `${dist} km / ${t} h`, {
          suffix: "km/h",
          maxLen: 4,
          spread: 4,
        });
      const t2 = t + ri(rng, 1, 4);
      return keypadAsk(
        rng,
        rate * t2,
        "rateDist",
        { d: dist, t, t2 },
        `${dist} km / ${t} h → ${t2} h`,
        { suffix: "km", maxLen: 5, spread: rate },
      );
    }
    case "convert": {
      if (ctx === "chain" || l.tier >= 3) {
        if (rng() < 0.5) {
          const v = pick(rng, [18, 36, 54, 72, 90, 108]);
          return keypadAsk(rng, v / 3.6, "convSpeed", { v }, `${v} km/h → m/s`, {
            suffix: "m/s",
            dot: true,
            places: 0,
            maxLen: 4,
            spread: 3,
          });
        }
        const cm = pick(rng, [250, 500, 750, 1000, 2500, 40000]);
        return keypadAsk(rng, cm / 100000, "convChain", { n: cm }, `${cm} cm → km`, {
          suffix: "km",
          dot: true,
          places: 5,
          maxLen: 8,
          spread: 3,
        });
      }
      const opts2: [string, string, number][] = [
        ["m", "cm", 100],
        ["km", "m", 1000],
        ["kg", "g", 1000],
        ["h", "min", 60],
        ["min", "s", 60],
        ["L", "mL", 1000],
      ];
      const [u1, u2, f] = pick(rng, opts2);
      const n = ri(rng, 2, byTier(l.tier, 9, 25, 60));
      return keypadAsk(rng, n * f, "convUnit", { n, u1, u2 }, `${n} ${u1} → ${u2}`, {
        suffix: u2,
        maxLen: 7,
        spread: f,
      });
    }
    case "onen": {
      const a = pick(rng, [2, 4, 5, 8]);
      const n = pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 5]);
      const b = a * n;
      return keypadAsk(rng, n, "ratioOneN", { a, b }, `${a}:${b} = 1:?`, {
        dot: true,
        places: Number.isInteger(n) ? 0 : 1,
        maxLen: 4,
        spread: 2,
      });
    }
    case "stronger": {
      for (let attempt = 0; attempt < 60; attempt++) {
        const a = ri(rng, 1, 6);
        const b = ri(rng, 1, 8);
        const c = ri(rng, 1, 6);
        const d = ri(rng, 1, 8);
        if (a * (c + d) === c * (a + b) || `${a}:${b}` === `${c}:${d}`) continue;
        const first = a / (a + b) > c / (c + d);
        const x = `${a}:${b}`;
        const y = `${c}:${d}`;
        return pickAsk(rng, first ? x : y, [first ? y : x], "ratioStronger", {}, undefined);
      }
      return pickAsk(rng, "2:3", ["1:3"], "ratioStronger", {});
    }
    case "kpair": {
      const k = ri(rng, 2, byTier(l.tier, 9, 12, 25));
      const x = ri(rng, 2, 9);
      return keypadAsk(rng, k, "ratioK", { x, y: x * k }, `y = k × ${x} = ${x * k}`, {
        maxLen: 3,
        spread: 3,
      });
    }
    case "table": {
      const k = ri(rng, 2, byTier(l.tier, 7, 12, 20));
      const xs = [1, 2, 3, 4, 5].slice(0, 4).map((x, i) => x + (rng() < 0.3 ? i : 0));
      const ux = uniq(xs);
      const miss = ri(rng, 1, ux.length - 1);
      const shown = ux.map((x, i) => (i === miss ? `${x} → ?` : `${x} → ${x * k}`)).join("   ");
      return keypadAsk(rng, ux[miss]! * k, "ratioTable", {}, shown, { maxLen: 4, spread: k });
    }
    case "dirInv": {
      const direct = rng() < 0.5;
      const key = pick(rng, direct ? SCENARIOS.direct : SCENARIOS.inverse);
      return pickAsk(
        rng,
        direct ? "§rp.direct" : "§rp.inverse",
        [direct ? "§rp.inverse" : "§rp.direct"],
        "ratioDirInv",
        { $s: `rp.sc.${key}` },
      );
    }
    case "workers": {
      const product = pick(rng, [12, 24, 36, 48, 60]);
      const divs = [2, 3, 4, 6, 12].filter((d) => product % d === 0);
      const w1 = pick(rng, divs);
      const w2 = pick(
        rng,
        divs.filter((d) => d !== w1),
      );
      return keypadAsk(
        rng,
        product / w2,
        "ratioWorkers",
        { w1, d1: product / w1, w2 },
        `${w1} × ${product / w1} = ${w2} × ?`,
        { maxLen: 3, spread: 3 },
      );
    }
    case "trap": {
      const a = ri(rng, 2, 4);
      const unit = ri(rng, 2, 5);
      const b = a + ri(rng, 2, 5);
      const x = unit * a;
      const answer = unit * b;
      const wrong = distinct(
        String(answer),
        [String(x + (b - a)), String(x + b), String(x * 2)],
        3,
        (k) => String(answer + k),
      );
      return pickAsk(rng, answer, wrong, "ratioTrap", { a, x, b });
    }
    default: {
      // addMult sort
      const add = shuffle(rng, SORT_ADD).slice(0, 2);
      const mul = shuffle(rng, SORT_MUL).slice(0, 2);
      const items = shuffle(rng, [...add, ...mul]).map((s) => ({ id: s, label: `§rp.am.${s}` }));
      return sortRound(
        items,
        [
          { id: "add", label: "§rp.addSame", icon: "➕" },
          { id: "mul", label: "§rp.scaleSame", icon: "✖️" },
        ],
        (id) => (add.includes(id) ? "add" : "mul"),
        "ratioAddMult",
      );
    }
  }
}

export function rollProportia(spec: RpSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "decimal":
      return decimal(rng, l, spec.kind, spec);
    case "fdp":
      return fdp(rng, l, spec.kind, spec);
    case "percent":
      return percent(rng, l, spec.kind);
    case "multiplier":
      return multiplier(rng, l, spec.kind);
    case "ratio":
      return ratio(rng, l, spec.kind, spec.ctx);
  }
}

void wrongNumbers;

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollProportia);
