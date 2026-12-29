import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Pick a Helper (compare lengths with a third object, Metrovia): two things that are never seen side by side, and a
// rack of sticks. Only one stick can prove which thing is longer: every other stick is shorter than both or longer
// than both. Tier 1: the helper's end falls between the two ends. Tier 2: the helper matches one thing exactly, the
// difference is smaller and there is one more stick. Tier 3: the two things may also be the same length.
// Sizes and places are percentages of the picture's width.

const THINGS = ["bench", "table", "ladder", "fence"] as const;
const COLORS = ["red", "blue", "green", "yellow"] as const;

export type HelperThingKey = (typeof THINGS)[number];
/** A colour name, not a hex code: scene text is number-formatted, which would break a code's digits. */
export type HelperColor = (typeof COLORS)[number];

export interface HelperThing {
  id: HelperThingKey;
  name: string;
  place: string;
  size: number;
  /** Where its left end is drawn, so its position says nothing about its size. */
  left: number;
}

export interface HelperStick {
  id: HelperColor;
  name: string;
  size: number;
}

/** How the two things relate to the one stick that proves the answer. */
export type HelperCase = "between" | "match" | "same";

const even = (rng: Rng, lo: number, hi: number): number => 2 * ri(rng, Math.ceil(lo / 2), Math.floor(hi / 2));

function lengths(rng: Rng, kind: HelperCase, tier: number): { a: number; b: number; proof: number; others: number[] } {
  if (kind === "same") {
    const v = even(rng, 36, 56);
    return { a: v, b: v, proof: v, others: [v - 8, v + 8, pick(rng, [v - 16, v + 16])] };
  }
  const small = even(rng, 32, 44);
  const big = small + pick(rng, kind === "between" ? [16, 18, 20] : [8, 10, 12]);
  const proof = kind === "between" ? small + even(rng, 8, big - small - 8) : pick(rng, [small, big]);
  const others = [small - byTier(tier, 10, 8, 8), big + byTier(tier, 10, 8, 8)];
  if (tier >= 2) others.push(pick(rng, [small - 16, big + 16]));
  const [a, b] = shuffle(rng, [small, big]) as [number, number];
  return { a, b, proof, others };
}

export function helperStick(rng: Rng, l: Level): Ask {
  const kind: HelperCase =
    l.tier <= 1 ? "between" : l.tier === 2 ? "match" : pick(rng, ["between", "match", "same"] as const);
  const ask: "long" | "short" = l.tier <= 1 ? "long" : pick<"long" | "short">(rng, ["long", "short"]);
  const { a, b, proof, others } = lengths(rng, kind, l.tier);
  const colors = shuffle(rng, [...COLORS]).slice(0, others.length + 1);
  const proofColor = colors[0]!;
  const sticks: HelperStick[] = shuffle(
    rng,
    [proof, ...others].map((size, i) => ({ id: colors[i]!, name: `§ph.stick.${colors[i]!}`, size })),
  );
  const longest = Math.max(...sticks.map((s) => s.size));
  const keys = shuffle(rng, [...THINGS]).slice(0, 2) as [HelperThingKey, HelperThingKey];
  const spots = shuffle(rng, ["pier", "shed"]);
  const things = [a, b].map((size, i): HelperThing => {
    const id = keys[i]!;
    return {
      id,
      name: `§ph.thing.${id}`,
      place: `§ph.place.${spots[i]!}`,
      size,
      left: even(rng, 2, 98 - Math.max(size, longest)),
    };
  });

  const right = a === b ? "same" : (a > b) === (ask === "long") ? keys[0] : keys[1];
  const correctId = `${right}:${proofColor}`;
  const answers: string[] = [...keys, ...(l.tier >= 3 ? ["same"] : [])];
  const options = answers.flatMap((w) =>
    sticks.map((s) => ({
      id: `${w}:${s.id}`,
      label: `${w === "same" ? "§ph.same" : `§ph.thing.${w}`}, ${s.name}`,
    })),
  );
  const misconception: Record<string, string> = {};
  for (const { id } of options) {
    if (id === correctId) continue;
    const [w, color] = id.split(":") as [string, string];
    misconception[id] =
      color !== proofColor ? "proof" : right === "same" ? "missed-same" : w === "same" ? "not-same" : "which";
  }

  return {
    game: "helperstick",
    payload: {
      things,
      sticks,
      same: l.tier >= 3,
      words: {
        places: "§ph.places",
        rack: "§ph.rack",
        question: `§ph.q.${ask}`,
        answer: `§ph.a.${ask}`,
        same: "§ph.same",
        proofq: "§ph.proofq",
        proof: "§ph.proof",
        empty: "§ph.empty",
        past: "§ph.past",
        before: "§ph.before",
        level: "§ph.level",
      },
    },
    correctId,
    options,
    prompt: `helper.${ask}${l.tier >= 3 ? ".same" : ""}`,
    vars: { $a: `ph.the.${keys[0]}`, $b: `ph.the.${keys[1]}` },
    title: "mea.helper",
    misconception,
  };
}
