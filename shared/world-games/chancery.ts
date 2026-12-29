import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import {
  byTier,
  catchRound,
  keypadAsk,
  opts,
  pick,
  pickAsk,
  ri,
  sortRound,
  type Ask,
  type Level,
} from "./common.js";
import { worldGameDefiner } from "./defineGame.js";

// Chancery (probability): a fairground of dice, spinners and lucky bags. One generator per family; the activity
// picks the family and its settings, the continent (grade) and tier set how big the numbers get.

export type PrbSpec =
  | { world: "prb"; family: "chance"; kind: "sort" | "sort2" | "bag" | "same" | "words" | "line" }
  | { world: "prb"; family: "outcomes"; kind: "list" | "two" | "missing" }
  | {
      world: "prb";
      family: "compare";
      kind: "more" | "fairSort" | "twice" | "design" | "tally" | "rigged";
    }
  | {
      world: "prb";
      family: "prob";
      kind: "fraction" | "match" | "sum" | "grid" | "sumFreq" | "tree";
    }
  | {
      world: "prb";
      family: "experiment";
      kind: "predict" | "trials" | "streak" | "fairGame" | "fairFix";
    };

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const frac = (n: number, d: number): string => {
  const g = gcd(n, d) || 1;
  return n === 0 ? "0" : d / g === 1 ? String(n / g) : `${n / g}/${d / g}`;
};
const uniq = <T>(items: T[]): T[] => [...new Set(items)];
const text = (t: string) => ({ kind: "text", text: t });
const row = (items: string[]) => ({ kind: "row", items });

const COLOURS = ["red", "blue", "green", "yellow"];
const DOT: Record<string, string> = { red: "🔴", blue: "🔵", green: "🟢", yellow: "🟡" };

const EVENTS = {
  sure: ["sunRises", "ballFalls", "tomorrowNext", "waterWet", "dayHours"],
  maybe: ["rainTomorrow", "rollSix", "teamWins", "headsCoin", "friendCalls"],
  never: ["catFlies", "fishBike", "rockSings", "cowMoon", "squareRound"],
};

/** A bag of counters where the target colour has `k` of `total`. Other counters share the remaining colours. */
function bagItems(rng: Rng, target: string, k: number, total: number): string[] {
  const others = shuffle(
    rng,
    COLOURS.filter((c) => c !== target),
  );
  const items: string[] = Array.from({ length: k }, () => DOT[target]!);
  for (let i = 0; i < total - k; i++) items.push(DOT[others[i % 2]!]!);
  return shuffle(rng, items);
}

const wordOf = (k: number, total: number): string =>
  k === 0 ? "impossible" : k === total ? "certain" : k * 2 > total ? "likely" : "unlikely";

function chance(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "sort":
    case "sort2": {
      const two = kind === "sort2";
      const n = byTier(l.tier, 3, 4, 5);
      const picks: [string, string][] = [];
      const kinds = two ? ["sure", "never"] : ["sure", "maybe", "never"];
      for (let i = 0; i < n; i++) {
        const k = kinds[i % kinds.length]!;
        const pool = (EVENTS as Record<string, string[]>)[k]!.filter(
          (e) => !picks.some((p) => p[0] === e),
        );
        picks.push([pick(rng, pool), k]);
      }
      const items = shuffle(rng, picks).map(([e]) => ({ id: e, label: `§pb.e.${e}` }));
      const bins = [
        { id: "sure", label: "§pb.sure", icon: "✅" },
        ...(two ? [] : [{ id: "maybe", label: "§pb.maybe", icon: "🤔" }]),
        { id: "never", label: "§pb.never", icon: "🚫" },
      ];
      return sortRound(
        items,
        bins,
        (id) => picks.find((p) => p[0] === id)![1],
        two ? "sortTwo" : "sortThreeWays",
      );
    }
    case "bag":
    case "same":
    case "words": {
      const total = ri(rng, 4, byTier(l.tier, 8, 10, 12));
      const simple = l.lv <= 1 || kind === "same";
      const target = pick(rng, COLOURS);
      let k: number;
      if (kind === "same") k = rng() < 0.5 ? total : 0;
      else if (simple) k = pick(rng, [0, total, ri(rng, 1, total - 1)]);
      else {
        for (;;) {
          k = pick(rng, [0, total, ri(rng, 1, total - 1), ri(rng, 1, total - 1)]);
          if (k * 2 !== total) break;
        }
      }
      const items = bagItems(rng, target, k, total);
      const picture = row(items);
      if (simple) {
        const w = k === total ? "sure" : k === 0 ? "never" : "maybe";
        return pickAsk(
          rng,
          `§pb.${w}`,
          ["sure", "maybe", "never"].filter((x) => x !== w).map((x) => `§pb.${x}`),
          "bagSimple",
          { $c: `pb.col.${target}` },
          picture,
        );
      }
      const w = wordOf(k, total);
      if (kind === "words") {
        const ticks = ["impossible", "unlikely", "likely", "certain"].map((x) => ({
          id: `§pb.w.${x}`,
          label: `§pb.w.${x}`,
        }));
        return {
          game: "hop",
          payload: { ticks, start: 0 },
          correctId: `§pb.w.${w}`,
          options: opts(ticks.map((t) => t.id)),
          prompt: "bagWords",
          vars: { $c: `pb.col.${target}`, bag: items.join(" ") },
        };
      }
      return pickAsk(
        rng,
        `§pb.w.${w}`,
        ["impossible", "unlikely", "likely", "certain"]
          .filter((x) => x !== w)
          .map((x) => `§pb.w.${x}`),
        "bagWord",
        { $c: `pb.col.${target}` },
        picture,
      );
    }
    default: {
      // line: place a chance word on the 0 to 1 scale
      const w = pick(rng, [
        "impossible",
        "unlikely",
        "even",
        "likely",
        "certain",
        ...(l.tier >= 2 ? ["unlikely", "likely"] : []),
      ]);
      const value: Record<string, number> = {
        impossible: 0,
        unlikely: 0.2,
        even: 0.5,
        likely: 0.8,
        certain: 1,
      };
      const ticks = Array.from({ length: 11 }, (_, i) => String(i / 10));
      const ans = String(value[w]!);
      const near = ticks.indexOf(ans);
      return {
        game: "hop",
        payload: { ticks: ticks.map((t) => ({ id: t, label: t })), start: 0 },
        correctId: ans,
        options: opts(uniq([ans, ticks[Math.min(10, near + 1)]!, ticks[Math.max(0, near - 1)]!])),
        prompt: "chanceLine",
        vars: { $w: `pb.w.${w}` },
      };
    }
  }
}

const faces = (n: number): string[] => Array.from({ length: n }, (_, i) => String(i + 1));

function outcomes(rng: Rng, l: Level, kind: string): Ask {
  if (kind === "list") {
    const choice = pick(
      rng,
      l.lv <= 2 ? ["die", "coin", "spinner"] : ["die", "coin", "spinner", "spinner"],
    );
    if (choice === "die") {
      const items = [...faces(6), "0", "7", "8"].slice(0, byTier(l.tier, 8, 9, 9));
      return catchRound(
        rng,
        "§pb.outcome",
        items.map((x) => ({ id: x, label: x })),
        faces(6),
        "outDie",
      );
    }
    if (choice === "coin") {
      const items = ["§pb.H", "§pb.T", "§pb.edge", "§pb.both"];
      return catchRound(
        rng,
        "§pb.outcome",
        items.map((x) => ({ id: x, label: x })),
        ["§pb.H", "§pb.T"],
        "outCoin",
      );
    }
    const k = ri(rng, 3, 4);
    const cols = shuffle(rng, COLOURS);
    const good = cols.slice(0, k).map((c) => `§pb.col.${c}`);
    const all = [...good, ...(k < 4 ? [`§pb.col.${cols[k]}`] : []), "§pb.col.purple"];
    return catchRound(
      rng,
      "§pb.outcome",
      all.map((x) => ({ id: x, label: x })),
      good,
      "outSpinner",
      { list: good.join(", ") },
    );
  }
  if (kind === "two") {
    const coins = l.tier >= 3 && l.lv >= 5 ? 3 : 2;
    const make = (n: number): string[] =>
      n === 0 ? [""] : make(n - 1).flatMap((s) => [`${s}§pb.H`, `${s}§pb.T`]);
    const all = make(coins);
    const answer = all.join(", ");
    const dropped = all.slice(0, -1).join(", ");
    const doubled = [...all.slice(0, -1), all[0]!].join(", ");
    const swapped = all.map((s, i) => (i === 1 ? all[0]! : s)).join(", ");
    return pickAsk(
      rng,
      answer,
      uniq([dropped, doubled, swapped].filter((x) => x !== answer)).slice(0, 3),
      "outTwo",
      { n: coins },
    );
  }
  // missing: a coin and a number
  const nums = faces(byTier(l.tier, 2, 3, 3));
  const combos = ["H", "T"].flatMap((c) => nums.map((n) => `§pb.${c}-${n}`));
  const missing = pick(rng, combos);
  const shown = combos.filter((c) => c !== missing);
  return pickAsk(rng, missing, shuffle(rng, shown).slice(0, 3), "outMissing", {
    list: shown.join(", "),
    k: nums.length,
  });
}

const sectorStr = (counts: number[], cols: string[]): string[] =>
  counts.flatMap((c, i) => Array.from({ length: c }, () => DOT[cols[i]!]!));

function compare(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "more": {
      for (;;) {
        const cols = shuffle(rng, COLOURS).slice(0, ri(rng, 2, 3));
        const counts = cols.map(() => ri(rng, 1, byTier(l.tier, 4, 5, 6)));
        const max = Math.max(...counts);
        const min = Math.min(...counts);
        if (
          counts.filter((c) => c === max).length !== 1 ||
          counts.filter((c) => c === min).length !== 1
        )
          continue;
        const most = rng() < 0.6;
        const target = cols[counts.indexOf(most ? max : min)]!;
        return pickAsk(
          rng,
          `§pb.col.${target}`,
          cols.filter((c) => c !== target).map((c) => `§pb.col.${c}`),
          most ? "cmpMost" : "cmpLeast",
          {},
          row(shuffle(rng, sectorStr(counts, cols))),
        );
      }
    }
    case "fairSort": {
      const items: { id: string; label: string }[] = [];
      const fair = new Set<string>();
      const n = byTier(l.tier, 4, 4, 5);
      for (let i = 0; items.length < n && i < 60; i++) {
        const cols = shuffle(rng, COLOURS).slice(0, ri(rng, 2, 3));
        const isFair = items.length % 2 === 0;
        const base = ri(rng, 1, 2);
        const counts = isFair
          ? cols.map(() => base)
          : cols.map((_, j) => (j === 0 ? base + ri(rng, 1, 2) : base));
        const label = sectorStr(counts, cols).join("");
        if (items.some((x) => x.id === label)) continue;
        items.push({ id: label, label });
        if (isFair) fair.add(label);
      }
      return sortRound(
        shuffle(rng, items),
        [
          { id: "fair", label: "§pb.fair", icon: "⚖️" },
          { id: "unfair", label: "§pb.unfair", icon: "🎭" },
        ],
        (id) => (fair.has(id) ? "fair" : "unfair"),
        "fairSort",
      );
    }
    case "twice": {
      const n = pick(rng, [3, 6, 9, 12]);
      return keypadAsk(rng, (2 * n) / 3, "twiceSpinner", { n }, `${n} → 2 : 1`, {
        maxLen: 2,
        spread: 2,
      });
    }
    case "design": {
      const half = ri(rng, 1, byTier(l.tier, 2, 3, 4));
      const b = ri(rng, 1, 3);
      const r = b + 2 * half;
      return keypadAsk(rng, half, "makeFair", { r, b }, `🔴 ${r}   🔵 ${b}`, {
        maxLen: 2,
        spread: 2,
      });
    }
    case "tally": {
      const fairT = faces(6).map(() => 10 + ri(rng, -3, 3));
      const rigged = faces(6).map(() => 6 + ri(rng, -2, 2));
      rigged[ri(rng, 0, 5)] = 24;
      const aIsFair = rng() < 0.5;
      const A = aIsFair ? fairT : rigged;
      const B = aIsFair ? rigged : fairT;
      return pickAsk(
        rng,
        aIsFair ? "B" : "A",
        [aIsFair ? "A" : "B"],
        "tallyRigged",
        {},
        text(`A: ${A.join(" ")}   B: ${B.join(" ")}`),
      );
    }
    default: {
      // rigged detective: one tally, fair or rigged
      const isRigged = rng() < 0.5;
      const t = faces(6).map(() => 10 + ri(rng, -3, 3));
      if (isRigged) t[ri(rng, 0, 5)] = 25;
      return pickAsk(
        rng,
        isRigged ? "§pb.rigged" : "§pb.fairDie",
        [isRigged ? "§pb.fairDie" : "§pb.rigged"],
        "riggedDetective",
        {},
        text(t.join("  ")),
      );
    }
  }
}

const DIE_EVENTS: { id: string; test: (n: number) => boolean }[] = [
  { id: "even", test: (n) => n % 2 === 0 },
  { id: "odd", test: (n) => n % 2 === 1 },
  { id: "gt4", test: (n) => n > 4 },
  { id: "lt3", test: (n) => n < 3 },
  { id: "prime", test: (n) => [2, 3, 5].includes(n) },
  { id: "mult3", test: (n) => n % 3 === 0 },
  { id: "six", test: (n) => n === 6 },
  { id: "not6", test: (n) => n !== 6 },
  { id: "lt7", test: (n) => n < 7 },
  { id: "lt4", test: (n) => n < 4 },
];

function prob(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "fraction": {
      if (rng() < 0.35) {
        const n = pick(rng, [4, 6, 8, 10, 12]);
        const k = ri(rng, 1, n - 1);
        const answer = frac(k, n);
        const wrong = uniq([frac(n - k, n), frac(k, n - k), frac(1, n), frac(n, k)]).filter(
          (x) => x !== answer,
        );
        return pickAsk(
          rng,
          answer,
          wrong.slice(0, 3),
          "fracSpinner",
          { k, n },
          row(sectorStr([k, n - k], ["red", "blue"])),
        );
      }
      const total = ri(rng, 5, byTier(l.tier, 10, 12, 20));
      const k = ri(rng, 1, total - 1);
      const target = pick(rng, COLOURS);
      const answer = frac(k, total);
      const wrong = uniq([
        frac(total - k, total),
        frac(k, total - k),
        frac(1, total),
        frac(k + 1, total),
      ]).filter((x) => x !== answer);
      return pickAsk(
        rng,
        answer,
        wrong.slice(0, 3),
        "fracBag",
        { $c: `pb.col.${target}`, total },
        row(bagItems(rng, target, k, total)),
      );
    }
    case "match": {
      const ev = pick(rng, DIE_EVENTS);
      const n = [1, 2, 3, 4, 5, 6].filter(ev.test).length;
      const answer = frac(n, 6);
      const pool = ["1/6", "1/3", "1/2", "2/3", "5/6", "1"].filter((x) => x !== answer);
      return pickAsk(rng, answer, shuffle(rng, pool).slice(0, 3), "matchDie", {
        $e: `pb.d.${ev.id}`,
      });
    }
    case "sum": {
      const d = pick(rng, [4, 5, 8, 10]);
      const a = ri(rng, 1, d - 2);
      const b = ri(rng, 1, d - a - 1);
      const c = d - a - b;
      const answer = frac(c, d);
      const wrong = uniq([
        frac(a + b, d),
        frac(c + 1, d),
        frac(c, d + 1),
        frac(Math.max(0, c - 1), d),
        frac(1, d),
      ]).filter((x) => x !== answer);
      return pickAsk(rng, answer, wrong.slice(0, 3), "sumToOne", { a: frac(a, d), b: frac(b, d) });
    }
    case "grid": {
      const k = pick(rng, l.tier <= 1 ? ["sum"] : ["sum", "sum", "atLeast", "doubles"]);
      if (k === "doubles")
        return keypadAsk(rng, 6, "gridDoubles", {}, "6 × 6", { maxLen: 2, spread: 2 });
      if (k === "atLeast") {
        const s = ri(rng, 8, 11);
        let c = 0;
        for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (x + y >= s) c++;
        return keypadAsk(rng, c, "gridAtLeast", { s }, "6 × 6", { maxLen: 2, spread: 3 });
      }
      const s = ri(rng, 2, 12);
      return keypadAsk(rng, Math.min(s - 1, 13 - s), "gridSum", { s }, "6 × 6", {
        maxLen: 2,
        spread: 3,
      });
    }
    case "sumFreq": {
      if (rng() < 0.5) {
        const s = ri(rng, 2, 12);
        const answer = Math.min(s - 1, 13 - s);
        return pickAsk(
          rng,
          answer,
          uniq(
            [answer + 1, answer - 1, answer + 2, 6, 5].filter((x) => x !== answer && x > 0),
          ).slice(0, 3),
          "waysToMake",
          { s },
        );
      }
      return pickAsk(rng, 7, [6, 8, 2], "mostCommonSum", {});
    }
    default: {
      // tree
      const stages = l.tier <= 1 ? 2 : 3;
      const counts = Array.from({ length: stages }, () => ri(rng, 2, 4));
      const total = counts.reduce((a, b) => a * b, 1);
      return keypadAsk(
        rng,
        total,
        "treeEnds",
        { list: counts.join(", ") },
        `${counts.join(" × ")} = ?`,
        { maxLen: 3, spread: 3 },
      );
    }
  }
}

function experiment(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "predict": {
      const setups: { n: number; p: [number, number]; k: string }[] = [
        { n: 50, p: [1, 2], k: "heads" },
        { n: 100, p: [1, 2], k: "heads" },
        { n: 60, p: [1, 6], k: "six" },
        { n: 30, p: [1, 6], k: "six" },
        { n: 40, p: [1, 4], k: "red" },
        { n: 24, p: [1, 3], k: "blue" },
        { n: 120, p: [1, 6], k: "six" },
      ];
      const s = pick(rng, l.tier <= 1 ? setups.slice(0, 3) : setups);
      return keypadAsk(
        rng,
        (s.n * s.p[0]) / s.p[1],
        "expect",
        { n: s.n, $what: `pb.x.${s.k}` },
        `${s.n} × ${s.p[0]}/${s.p[1]}`,
        { maxLen: 3, spread: 4 },
      );
    }
    case "trials": {
      const [a, b] = pick(rng, [
        [10, 1000],
        [20, 500],
        [5, 200],
        [50, 5000],
        [10, 100],
        [100, 10000],
      ]) as [number, number];
      const swap = rng() < 0.5;
      return pickAsk(rng, String(b), [String(a)], "moreTrials", {
        x: swap ? b : a,
        y: swap ? a : b,
      });
    }
    case "streak": {
      const n = ri(rng, 3, 8);
      return pickAsk(
        rng,
        "§pb.sameChance",
        ["§pb.dueOther", "§pb.moreLikely", "§pb.lessLikely"],
        rng() < 0.6 ? "streakCoin" : "streakDie",
        { n },
      );
    }
    case "fairGame": {
      const fair = rng() < 0.5;
      const a = ri(rng, 1, 3);
      const b = fair
        ? a
        : a +
          pick(
            rng,
            [1, -1].filter((d) => a + d >= 1 && a + d <= 4),
          );
      const nums = shuffle(rng, faces(6));
      const A = nums.slice(0, a).sort();
      const B = nums.slice(a, a + b).sort();
      return pickAsk(
        rng,
        fair ? "§pb.fair" : "§pb.unfair",
        [fair ? "§pb.unfair" : "§pb.fair"],
        "gameFair",
        { a: A.join(", "), b: B.join(", ") },
      );
    }
    default: {
      const a = ri(rng, 2, 4);
      const b = ri(rng, 1, a - 1);
      return keypadAsk(rng, a - b, "gameFix", { a, b }, `A ${a}   B ${b}`, {
        maxLen: 2,
        spread: 2,
      });
    }
  }
}

export function rollChancery(spec: PrbSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "chance":
      return chance(rng, l, spec.kind);
    case "outcomes":
      return outcomes(rng, l, spec.kind);
    case "compare":
      return compare(rng, l, spec.kind);
    case "prob":
      return prob(rng, l, spec.kind);
    case "experiment":
      return experiment(rng, l, spec.kind);
  }
}

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollChancery);
