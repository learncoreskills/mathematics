import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Fact Fishing (K): a hook shows a plus or minus fact within 5 and the child catches the fish wearing the missing number.
// Fish 0 to 5 are always all in the pond, so no fish stands out. A trip is 3 facts, with both signs in every trip.
// Tier 1 "bubbles": the fact is also shown as bubbles (a group joins, or some pop). Tier 2 "numbers": numerals only.
// Tier 3 "hidden": a number inside the fact is hidden; every trip has a hidden start ("? − 2 = 1"), where the two shown
// numbers are added although the sign says minus, and a hidden part of a sum, where they are taken apart.
// Answer: the fish caught, in order, "3 1 4". A wrong catch ends the trip: "1:5" (second fact, fish 5).

const MODES = ["bubbles", "numbers", "hidden"] as const;
type Kind = "plus" | "minus" | "gapSecond" | "gapFirst" | "gone" | "start";

interface Fact {
  kind: Kind;
  /** first op second = result; the number at `hide` is the one to catch. */
  sign: "+" | "−";
  nums: [number, number, number];
  hide: 0 | 1 | 2;
}

const isPlus = (kind: Kind): boolean => kind === "plus" || kind === "gapSecond" || kind === "gapFirst";

/** One fact. `zero` asks for a zero fact ("3 + 0", "4 − 4"); otherwise both parts are 1 or more. */
function fact(rng: Rng, kind: Kind, zero: boolean): Fact {
  if (isPlus(kind)) {
    const total = ri(rng, 2, 5);
    let a = ri(rng, 1, total - 1);
    let b = total - a;
    // The first group is never the empty one, so the bubbles always start with something.
    if (zero) [a, b] = [total, 0];
    // The hidden part may be the zero, but the shown part never is.
    if (kind === "gapFirst") return { kind, sign: "+", nums: [b, a, total], hide: 0 };
    return { kind, sign: "+", nums: [a, b, total], hide: kind === "gapSecond" ? 1 : 2 };
  }
  // taken >= 1, so adding the two shown numbers of a result fact is always wrong.
  const left = zero ? 0 : ri(rng, 1, 4);
  const taken = ri(rng, 1, 5 - left);
  return { kind, sign: "−", nums: [left + taken, taken, left], hide: kind === "gone" ? 1 : kind === "start" ? 0 : 2 };
}

/** The family of a fact (its whole and smaller part): a trip never repeats one, so a caught fact gives nothing away. */
function family(f: Fact): string {
  const [x, y, z] = f.nums;
  const whole = f.sign === "+" ? z : x;
  const part = f.sign === "+" ? x : y;
  return `${whole}:${Math.min(part, whole - part)}`;
}

function trip(rng: Rng, mode: (typeof MODES)[number]): Fact[] {
  const kinds: Kind[] =
    mode === "hidden"
      ? ["start", pick(rng, ["gapSecond", "gapFirst"] as const), pick(rng, ["start", "gone", "gapSecond", "gapFirst"] as const)]
      : ["plus", "minus", pick(rng, ["plus", "minus"] as const)];
  const facts: Fact[] = [];
  kinds.forEach((kind, i) => {
    // Only the third fact may be a zero fact; a hidden start never is, or adding would not be needed.
    let next = fact(rng, kind, i === 2 && kind !== "start" && rng() < 0.25);
    while (facts.some((f) => family(f) === family(next))) next = fact(rng, kind, false);
    facts.push(next);
  });
  return shuffle(rng, facts);
}

/** The likely slip behind catching fish `n` for this fact. */
function slip(f: Fact, n: number): string {
  const answer = f.nums[f.hide];
  const shown = f.nums.filter((_, i) => i !== f.hide) as [number, number];
  const [p, q] = shown;
  if (f.hide === 2) {
    if (f.sign === "+" && n === Math.abs(p - q)) return "tookAway";
    if (f.sign === "−" && n === p + q) return "added";
  } else {
    const hiddenStart = f.kind === "start";
    if (hiddenStart && n === Math.abs(p - q)) return "startTaken";
    if (!hiddenStart && n === p + q) return "partAdded";
  }
  if (shown.includes(n)) return "copied";
  return Math.abs(n - answer) === 1 ? "near" : "far";
}

export function factFish(rng: Rng, l: Level): Ask {
  const mode = MODES[Math.min(3, Math.max(1, l.tier)) - 1]!;
  const facts = trip(rng, mode);
  const answers = facts.map((f) => f.nums[f.hide]);
  const correctId = answers.join(" ");

  const options = [{ id: correctId, label: correctId }];
  const misconception: Record<string, string> = {};
  facts.forEach((f, i) => {
    for (let n = 0; n <= 5; n++) {
      if (n === answers[i]) continue;
      const id = `${i}:${n}`;
      options.push({ id, label: id });
      misconception[id] = slip(f, n);
    }
  });

  const word = (key: string): string => `§ff.${key}`;
  return {
    game: "factfish",
    payload: {
      casts: facts.map((f) => ({
        sign: f.sign,
        hide: f.hide,
        shown: f.nums.filter((_, i) => i !== f.hide),
        bubbles: mode === "bubbles" ? [f.nums[0], f.nums[1]] : [],
        pond: shuffle(rng, [0, 1, 2, 3, 4, 5]),
      })),
      words: {
        how: word("how"),
        fact: word("fact"),
        what: word("what"),
        pond: word("pond"),
        fish: word("fish"),
        bucket: word("bucket"),
        caught: word("caught"),
      },
    },
    correctId,
    options,
    prompt: `factfish.${mode}`,
    vars: {},
    title: "op.factfish",
    misconception,
  };
}
