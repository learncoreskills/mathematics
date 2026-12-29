import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Fill the Order Chart (build a 1:1 pictogram, G1): a market order card says how many fruit each row of the chart needs;
// the child carries fruit from the crate into the rows, one picture for one fruit, and no running count is shown.
// Tier 1: 2 rows, each with its number. Tier 3: 3 rows, one number, one comparison, and the last row from the total.
// Tier 2: 3 rows, one number, one "more than" and one "fewer than".

export type Fruit = "apple" | "plum" | "lemon";
export const FRUITS: readonly Fruit[] = ["apple", "plum", "lemon"];
export type Counts = Record<Fruit, number>;
export type Chart = Record<Fruit, Counts>;

export type OrderLine =
  | { kind: "num"; fruit: Fruit; n: number }
  | { kind: "more" | "fewer"; fruit: Fruit; n: number; than: Fruit }
  | { kind: "ask"; fruit: Fruit }
  | { kind: "total"; n: number };

const MARKS: Record<Fruit, string> = { apple: "●", plum: "▲", lemon: "■" };

/** The answer: for each row in drawing order, how many apples, plums and lemons it holds (`plum:0.3.0-apple:5.0.0`). */
export const orderFillId = (rows: readonly Fruit[], chart: Chart): string =>
  rows.map((r) => `${r}:${FRUITS.map((f) => String(chart[r][f])).join(".")}`).join("-");

/** A chart whose rows each hold only their own fruit. */
function pure(counts: Counts): Chart {
  const only = (row: Fruit): Counts => ({ apple: 0, plum: 0, lemon: 0, [row]: counts[row] });
  return { apple: only("apple"), plum: only("plum"), lemon: only("lemon") };
}

export function orderFill(rng: Rng, l: Level): Ask {
  const [a, b, c] = shuffle(rng, [...FRUITS]) as [Fruit, Fruit, Fruit];
  const counts: Counts = { apple: 0, plum: 0, lemon: 0 };
  const used: Fruit[] = l.tier === 1 ? [a, b] : [a, b, c];
  let card: OrderLine[];
  /** Charts a typical mistake would build, by the name of the mistake. */
  const slips: [Partial<Counts>, string][] = [];

  if (l.tier === 1) {
    counts[a] = ri(rng, 2, 6);
    counts[b] = pick(rng, [2, 3, 4, 5, 6].filter((n) => n !== counts[a] && n + counts[a] <= 10));
    card = [
      { kind: "num", fruit: a, n: counts[a] },
      { kind: "num", fruit: b, n: counts[b] },
    ];
    slips.push([{ [a]: counts[b], [b]: counts[a] }, "swap"]);
  } else if (l.tier === 2) {
    const base = ri(rng, 3, 6);
    const up = ri(rng, 1, 3);
    const down = ri(rng, 1, 2);
    counts[a] = base;
    counts[b] = base + up;
    counts[c] = base - down;
    const clues: OrderLine[] = shuffle(rng, [
      { kind: "more", fruit: b, n: up, than: a },
      { kind: "fewer", fruit: c, n: down, than: a },
    ] as OrderLine[]);
    card = [{ kind: "num", fruit: a, n: base }, ...clues];
    slips.push(
      [{ [b]: up }, "amount"],
      [{ [c]: down }, "amount"],
      [{ [b]: base - up }, "direction"],
      [{ [c]: base + down }, "direction"],
      [{ [b]: counts[c], [c]: counts[b] }, "swap"],
    );
  } else {
    const more = ri(rng, 0, 1) === 1;
    const cases: [number, number, number][] = [];
    for (let base = 2; base <= 7; base++) {
      for (let gap = 1; gap <= 3; gap++) {
        const second = more ? base + gap : base - gap;
        for (let rest = 1; rest <= 6; rest++) if (second >= 1 && base + second + rest <= 18) cases.push([base, gap, rest]);
      }
    }
    const [base, gap, rest] = pick(rng, cases);
    const second = more ? base + gap : base - gap;
    const flipped = more ? base - gap : base + gap;
    const total = base + second + rest;
    counts[a] = base;
    counts[b] = second;
    counts[c] = rest;
    const clues: OrderLine[] = shuffle(rng, [
      { kind: "num", fruit: a, n: base },
      { kind: more ? "more" : "fewer", fruit: b, n: gap, than: a },
    ] as OrderLine[]);
    card = [...clues, { kind: "ask", fruit: c }, { kind: "total", n: total }];
    slips.push(
      // A row has 10 spaces: a child who copies a bigger total fills it to the end.
      [{ [c]: Math.min(total, 10) }, "total"],
      [{ [b]: gap }, "amount"],
      [{ [b]: gap, [c]: total - base - gap }, "amount"],
      [{ [b]: flipped }, "direction"],
      [{ [b]: flipped, [c]: total - base - flipped }, "direction"],
      [{ [b]: rest, [c]: second }, "swap"],
    );
  }

  const rows = shuffle(rng, used);
  const right = pure(counts);
  const correctId = orderFillId(rows, right);
  const label = (chart: Chart): string => rows.map((r) => `${MARKS[r]} ${FRUITS.map((f) => String(chart[r][f])).join("/")}`).join(", ");
  const options = [{ id: correctId, label: label(right) }];
  const misconception: Record<string, string> = {};
  const wrong = (chart: Chart, tag: string): void => {
    const id = orderFillId(rows, chart);
    if (id === correctId || misconception[id] !== undefined) return;
    if (rows.some((r) => FRUITS.some((f) => chart[r][f] < 0 || chart[r][f] > 10))) return;
    options.push({ id, label: label(chart) });
    misconception[id] = tag;
  };
  for (const [change, tag] of slips) wrong(pure({ ...counts, ...change }), tag);
  for (const r of rows) {
    wrong(pure({ ...counts, [r]: counts[r] - 1 }), "count");
    wrong(pure({ ...counts, [r]: counts[r] + 1 }), "count");
    // One fruit of the row swapped for another kind.
    for (const f of FRUITS) if (f !== r) wrong({ ...right, [r]: { ...right[r], [r]: counts[r] - 1, [f]: 1 } }, "mixed");
  }

  return {
    game: "orderfill",
    payload: {
      rows: rows.map((id) => ({ id, name: `§of.row.${id}`, add: `§of.add.${id}`, take: `§of.take.${id}` })),
      crate: FRUITS.map((id) => ({ id, name: `§of.one.${id}`, pick: `§of.pick.${id}` })),
      card,
      titles: { apple: "§of.title.apple", plum: "§of.title.plum", lemon: "§of.title.lemon" },
      many: { apple: "§of.many.apple", plum: "§of.many.plum", lemon: "§of.many.lemon" },
      words: {
        card: "§of.card",
        crate: "§of.crate",
        key: "§of.key",
        colon: "§of.colon",
        more: "§of.more",
        fewer: "§of.fewer",
        total: "§of.total",
        fruit: "§of.fruit",
      },
    },
    correctId,
    options,
    prompt: byTier(l.tier, "ofRead", "ofCompare", "ofTotal"),
    vars: {},
    misconception,
  };
}
