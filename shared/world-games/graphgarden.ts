import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Picture Graph Garden (Sorting Square, Chartlands K): every child picked one fruit card. The child puts the cards on a
// picture graph, one per square, from the start line with no holes, then reads the rows to compare them.
// Tier 1: two rows, "which do more children like?" (at least 2 apart). Tier 2: three rows, most or fewest.
// Tier 3: three rows, "tap every fruit that more (or fewer) children like than X" (one or two answers).
//
// A right answer is "fruit=count" for every row and then "top=<fruit>+<fruit>" (row order). The game names a wrong one:
// `wrong-row`, `gap`, `fewer` / `more` (a row on the wrong side), `middle`, `named` (the compared fruit), `missed`.

export type GardenAsk = "more" | "most" | "fewest" | "moreThan" | "fewerThan";

export const FRUITS: [id: string, art: string][] = [
  ["apple", "🍎"],
  ["banana", "🍌"],
  ["pear", "🍐"],
  ["strawberry", "🍓"],
  ["orange", "🍊"],
];

/** Squares in every row, so the grid itself never tells a count. */
export const SQUARES = 6;

const PROMPT: Record<GardenAsk, string> = { more: "pgMore", most: "pgMost", fewest: "pgFewest", moreThan: "pgMoreThan", fewerThan: "pgFewerThan" };

export function graphgarden(rng: Rng, l: Level): Ask {
  const fruits = shuffle(rng, FRUITS).slice(0, l.tier <= 1 ? 2 : 3);
  let counts: number[];
  if (l.tier <= 1) {
    const low = ri(rng, 1, 3);
    counts = shuffle(rng, [low, ri(rng, low + 2, 5)]);
  } else {
    const range = l.tier === 2 ? [1, 2, 3, 4, 5] : [2, 3, 4, 5, 6];
    counts = shuffle(rng, range).slice(0, 3);
  }
  const rows = fruits.map(([id, art], i) => ({ id, art, count: counts[i]! }));
  const ranked = [...rows].sort((a, b) => a.count - b.count);

  const ask: GardenAsk = l.tier <= 1 ? "more" : l.tier === 2 ? pick(rng, ["most", "fewest"] as const) : pick(rng, ["moreThan", "fewerThan"] as const);
  const high = ask !== "fewest" && ask !== "fewerThan";
  let named = "";
  let answer: string[];
  if (ask === "moreThan" || ask === "fewerThan") {
    // The compared row is the middle one (one answer) or the far end (two answers), so there is always an answer.
    const other = ranked[ri(rng, 0, 1) === 0 ? 1 : high ? 0 : 2]!;
    named = other.id;
    answer = rows.filter((r) => (high ? r.count > other.count : r.count < other.count)).map((r) => r.id);
  } else {
    answer = [ranked[high ? ranked.length - 1 : 0]!.id];
  }
  const correctId = [...rows.map((r) => `${r.id}=${r.count}`), `top=${answer.join("+")}`].join(",");

  const side = high ? "fewer" : "more";
  const tags = [
    "wrong-row",
    "gap",
    ...(named !== "" ? ["named", "missed", side] : l.tier >= 2 ? [side, "middle"] : [side]),
  ];

  const cards = shuffle(
    rng,
    rows.flatMap((r) => Array.from({ length: r.count }, () => r.id)),
  ).map((fruit, i) => ({ id: `c${i}`, fruit }));

  return {
    game: "graphgarden",
    payload: {
      rows: rows.map(({ id, art }) => ({ id, art, name: `§pg.name.${id}`, rowName: `§pg.row.${id}` })),
      cards,
      squares: SQUARES,
      ask,
      named,
      words: { heap: "§pg.heap", graph: "§pg.graph", square: "§pg.square", answer: named === "" ? "§pg.answer" : "§pg.answerAll" },
    },
    correctId,
    options: shuffle(rng, [
      { id: correctId, label: answer.map((id) => `§pg.name.${id}`).join(" + ") },
      ...tags.map((id) => ({ id, label: `§pg.opt.${id === "wrong-row" ? "wrongRow" : id}` })),
    ]),
    prompt: PROMPT[ask],
    vars: named === "" ? {} : { $fruit: `pg.the.${named}` },
    title: "dat.graphgarden",
    misconception: Object.fromEntries(tags.map((id) => [id, id])),
  };
}
