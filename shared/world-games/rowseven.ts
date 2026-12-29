import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Even Rows (Pictogram Park): the child lifts pictures off a pictogram row until two rows are the same length, so the
// lifted pictures are "how many more / fewer". Tier 1: two rows, say the number. Tier 2: three rows, find the two
// named ones, bigger rows. Tier 3: four rows, the difference is given and the child finds the row that has it.

const THINGS = [
  { key: "duck", emoji: "🦆" },
  { key: "frog", emoji: "🐸" },
  { key: "balloon", emoji: "🎈" },
  { key: "bike", emoji: "🚲" },
  { key: "butterfly", emoji: "🦋" },
  { key: "dog", emoji: "🐶" },
];

export interface EvenRow {
  id: string;
  emoji: string;
  /** Plural name, a strings token. */
  name: string;
  n: number;
}

interface Plan {
  lengths: number[];
  /** Index of the first named row ({a}; the only named row in "find" rounds is `b`). */
  a: number;
  b: number;
  /** The row the child lifts from, and how many. */
  from: number;
  d: number;
}

/** Two or three rows; the two named ones differ by `d`. */
function comparePlan(rng: Rng, tier: number): Plan {
  const d = tier <= 1 ? ri(rng, 1, 2) : ri(rng, 1, 5);
  const long = tier <= 1 ? ri(rng, d + 1, 6) : ri(rng, Math.max(5, d + 2), 9);
  const named = [long, long - d];
  const extra = tier <= 1 ? [] : [pick(rng, [2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !named.includes(n)))];
  const order = shuffle(rng, [0, 1, 2].slice(0, 2 + extra.length));
  const all = [...named, ...extra];
  const lengths = order.map((i) => all[i]!);
  const a = order.indexOf(0);
  return { lengths, a, b: order.indexOf(1), from: a, d };
}

/** Four rows of different lengths; exactly one has `d` more (or fewer) than row `b`. */
function findPlan(rng: Rng, fewer: boolean): Plan {
  const d = ri(rng, 1, 5);
  const base = fewer ? ri(rng, d + 1, 8) : ri(rng, 2, 9 - d);
  const named = [base, fewer ? base - d : base + d];
  const rest = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !named.includes(n))).slice(0, 2);
  const all = [...named, ...rest];
  const order = shuffle(rng, [0, 1, 2, 3]);
  const lengths = order.map((i) => all[i]!);
  const b = order.indexOf(0);
  const target = order.indexOf(1);
  return { lengths, a: target, b, from: fewer ? b : target, d };
}

export function rowsEven(rng: Rng, l: Level): Ask {
  // The pictures are drawn first, so the difference comes later in the stream and varies from seed to seed.
  const things = shuffle(rng, THINGS);
  const fewer = pick(rng, [false, true]);
  const find = l.tier >= 3;
  const plan = find ? findPlan(rng, fewer) : comparePlan(rng, l.tier);
  const rows: EvenRow[] = things.slice(0, plan.lengths.length).map((t, i) => ({ id: t.key, emoji: t.emoji, name: `§re.${t.key}`, n: plan.lengths[i]! }));

  // Answer: pictures lifted per row, then the number said ("x" where the number is given by the question).
  const id = (lifts: number[], said: number | "x"): string => `L${lifts.join("-")}_${said}`;
  const only = (row: number, n: number): number[] => rows.map((_, i) => (i === row ? n : 0));
  const label = (lifts: number[], said: number | "x"): string =>
    `${rows.map((r, i) => (lifts[i]! > 0 ? `${r.emoji}−${lifts[i]}` : "")).join("") || "0"}${said === "x" ? "" : ` · ${said}`}`;

  const correctId = id(only(plan.from, plan.d), find ? "x" : plan.d);
  const options = [{ id: correctId, label: label(only(plan.from, plan.d), find ? "x" : plan.d) }];
  const misconception: Record<string, string> = {};
  const add = (lifts: number[], said: number | "x", tag: string): void => {
    const key = id(lifts, said);
    if (key === correctId || options.some((o) => o.id === key)) return;
    options.push({ id: key, label: label(lifts, said) });
    misconception[key] = tag;
  };
  rows.forEach((row, r) => {
    for (let n = 1; n <= row.n; n++) {
      const tag = r === plan.from ? "not-even" : find ? "other-row" : "wrong-row";
      if (find) {
        if (!(r === plan.from && n === plan.d)) add(only(r, n), "x", tag);
      } else if (r !== plan.from || n !== plan.d) {
        add(only(r, n), n, tag);
        add(only(r, n), plan.d, tag);
      }
    }
  });
  if (!find) {
    for (let said = 1; said <= 9; said++) {
      add(only(plan.from, plan.d), said, rows.some((r) => r.n === said) ? "read-row" : "miscount");
      add(only(plan.from, 0), said, "not-even");
    }
  }

  // A "find" round compares with a row ("the duck row"), the others with the things ("ducks").
  const vars: Record<string, string | number> = {
    $b: `${find ? "re.row." : "re."}${rows[plan.b]!.id}`,
    d: plan.d,
  };
  if (!find) vars["$a"] = `re.${rows[plan.a]!.id}`;

  return {
    game: "rowseven",
    payload: {
      rows,
      mode: find ? "find" : "number",
      words: { chart: "§re.chart", key: "§re.key", lift: "§re.lift", basket: "§re.basket", numbers: "§re.numbers" },
    },
    correctId,
    options,
    prompt: find ? `${fewer ? "reFindFewer" : "reFind"}${plan.d === 1 ? "One" : ""}` : fewer ? "reFewer" : "reMore",
    vars,
    title: "dat.rowseven",
    misconception,
  };
}
