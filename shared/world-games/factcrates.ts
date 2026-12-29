import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Fact Crates (K): plus and minus fact cards within 5 ride a belt and the child puts each into the crate for its answer,
// so different facts with the same answer end up together.
// Tier 1 "shells": 4 cards, crates 0 to 5; shells act out the whole fact (two groups join, or some are crossed out).
// Tier 2 "cards": 5 cards, numbers only, two or more of them share a crate.
// Tier 3 "crates": the 3 crates are facts too, so both sides must be worked out.
// Answer: the crate of each card in belt order, "3 1 4". A wrong sort names the first wrong card: "1:5".

const MODES = ["shells", "cards", "crates"] as const;
type Sign = "+" | "−";

interface Fact {
  a: number;
  b: number;
  sign: Sign;
}

const value = (f: Fact): number => (f.sign === "+" ? f.a + f.b : f.a - f.b);
const text = (f: Fact): string => `${String(f.a)} ${f.sign} ${String(f.b)}`;
/** Same sign and same numbers in either order: "1 + 4" and "4 + 1" look like partners without any adding. */
const shape = (f: Fact): string => `${f.sign}${String(Math.min(f.a, f.b))}${String(Math.max(f.a, f.b))}`;

const ALL: Fact[] = [];
for (let a = 0; a <= 5; a++) {
  for (let b = 0; b <= 5; b++) {
    if (a + b <= 5) ALL.push({ a, b, sign: "+" });
    if (b <= a) ALL.push({ a, b, sign: "−" });
  }
}
/** Facts with no zero in them as numbers to work with. */
const PLAIN = ALL.filter((f) => f.a > 0 && f.b > 0);

/** `count` different facts: always a plus and a minus with no zero; zero facts turn up now and then. */
function deal(rng: Rng, count: number, pool: Fact[]): Fact[] {
  const plain = pool.filter((f) => f.a > 0 && f.b > 0);
  const out: Fact[] = [pick(rng, plain.filter((f) => f.sign === "+")), pick(rng, plain.filter((f) => f.sign === "−"))];
  while (out.length < count) {
    const next = pick(rng, rng() < 0.15 ? pool : plain);
    if (!out.some((f) => text(f) === text(next))) out.push(next);
  }
  return out;
}

/** Tiers 1 and 2: at least three different answers; tier 2 also has two cards that share one. */
function numberCards(rng: Rng, mode: "shells" | "cards"): Fact[] {
  // A shell story starts from a group, so a shell card's first number is never 0.
  const pool = mode === "shells" ? ALL.filter((f) => f.a > 0) : ALL;
  const count = mode === "shells" ? 4 : 5;
  let cards = deal(rng, count, pool);
  const kinds = (): number => new Set(cards.map(value)).size;
  while (kinds() < 3 || (mode === "cards" && kinds() === count)) cards = deal(rng, count, pool);
  return shuffle(rng, cards);
}

/** Tier 3: three crate facts with different answers, then 6 cards, none of them looking like a crate. */
function factCrates(rng: Rng): { crates: Fact[]; cards: Fact[] } {
  const values = shuffle(rng, [0, 1, 2, 3, 4, 5]).slice(0, 3);
  const crates = values.map((v) => pick(rng, PLAIN.filter((f) => value(f) === v)));
  const taken = new Set(crates.map(shape));
  const pools = values.map((v) => ALL.filter((f) => value(f) === v && !taken.has(shape(f))));
  const make = (): Fact[] => {
    const cards: Fact[] = [];
    // Two crates are sure to be used; the other four cards go anywhere.
    const homes = [...shuffle(rng, [0, 1, 2]).slice(0, 2), ri(rng, 0, 2), ri(rng, 0, 2), ri(rng, 0, 2), ri(rng, 0, 2)];
    for (const home of homes) {
      const free = pools[home]!.filter((f) => !cards.some((c) => text(c) === text(f)));
      const plain = free.filter((f) => f.a > 0 && f.b > 0);
      if (free.length === 0) return [];
      cards.push(pick(rng, plain.length > 0 && rng() < 0.8 ? plain : free));
    }
    return cards;
  };
  let cards = make();
  while (cards.length === 0 || new Set(cards.map((c) => c.sign)).size < 2) cards = make();
  return { crates, cards: shuffle(rng, cards) };
}

/** The likely slip behind putting card `f` in a crate worth `n`. `crate` is the crate's own fact in tier 3. */
function slip(f: Fact, n: number, crate: Fact | undefined): string {
  if (f.sign === "+" && n === Math.abs(f.a - f.b)) return "tookAway";
  if (f.sign === "−" && n === f.a + f.b) return "added";
  if (crate) {
    if ([crate.a, crate.b].some((x) => x === f.a || x === f.b)) return "matched";
  } else if (n === f.a || n === f.b) return "copied";
  return Math.abs(n - value(f)) === 1 ? "near" : "far";
}

export function factCratesRound(rng: Rng, l: Level): Ask {
  const mode = MODES[Math.min(3, Math.max(1, l.tier)) - 1]!;
  let cards: Fact[];
  let crates: Fact[] = [];
  if (mode === "crates") ({ cards, crates } = factCrates(rng));
  else cards = numberCards(rng, mode);
  const worth = crates.length > 0 ? crates.map(value) : [0, 1, 2, 3, 4, 5];
  const homes = cards.map((f) => worth.indexOf(value(f)));
  const correctId = homes.join(" ");

  const options = [{ id: correctId, label: correctId }];
  const misconception: Record<string, string> = {};
  cards.forEach((f, i) => {
    worth.forEach((n, k) => {
      if (k === homes[i]) return;
      const id = `${String(i)}:${String(k)}`;
      options.push({ id, label: id });
      misconception[id] = slip(f, n, crates[k]);
    });
  });

  const word = (key: string): string => `§fc.${key}`;
  return {
    game: "factcrates",
    payload: {
      cards: cards.map((f) => ({ text: text(f), shells: mode === "shells" ? [f.a, f.b] : [] })),
      crates: crates.length > 0 ? crates.map(text) : worth.map(String),
      words: {
        how: word(`how.${mode}`),
        belt: word("belt"),
        front: word("front"),
        shells: word("shells"),
        and: word("and"),
        crossed: word("crossed"),
        crate: word("crate"),
        back: word("back"),
        empty: word("empty"),
      },
    },
    correctId,
    options,
    prompt: `factcrates.${mode}`,
    vars: {},
    title: "op.factcrates",
    misconception,
  };
}
