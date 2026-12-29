import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Seesaw Scales (compare two weights, Metrovia K): closed harbour parcels whose weight cannot be seen. The child
// puts them on a seesaw and reads the tilt. Tier 1: two parcels of one size, tap the heavier or lighter one.
// Tier 2: two sizes (the big one is often the lighter), sometimes the same weight. Tier 3: three parcels on the
// quay, the child weighs the two named in a sentence and finishes it: heavier than, lighter than, as heavy as.

export type ParcelKind = "redBox" | "blueSack" | "greenBarrel" | "yellowChest";

export interface Parcel {
  id: ParcelKind;
  name: string;
  /** Drawn size 1 (small) to 3 (big); it says nothing about the weight. */
  size: 1 | 2 | 3;
  weight: number;
}

const KINDS: ParcelKind[] = ["redBox", "blueSack", "greenBarrel", "yellowChest"];
/** French grammatical gender of each parcel, for the words that agree with the first one named. */
const FEMININE: ParcelKind[] = ["redBox"];
/** How far the beam leans when the two sides differ, by tier (degrees). */
const TILT = [16, 13, 10] as const;

export function seesaw(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const kinds = shuffle(rng, KINDS).slice(0, tier === 3 ? 3 : 2);
  const [first, second, spare] = kinds as [ParcelKind, ParcelKind, ParcelKind?];

  // How the first named parcel compares with the second: 1 heavier, -1 lighter, 0 the same.
  const relation = tier === 1 ? pick(rng, [1, -1]) : tier === 2 ? pick(rng, [1, 1, -1, -1, 0]) : pick(rng, [1, -1, 0]);
  const low = ri(rng, 2, 5);
  const high = low + ri(rng, tier === 1 ? 3 : 1, 4);
  const weightA = relation > 0 ? high : low;
  const weightB = relation < 0 ? high : low;

  // Tier 1: one size. Later: clearly different sizes, and two times in three the bigger one is not the heavier one.
  let sizeA: Parcel["size"] = 2;
  let sizeB: Parcel["size"] = 2;
  if (tier > 1) {
    const trap = ri(rng, 0, 2) > 0;
    const aBig = relation === 0 ? ri(rng, 0, 1) === 0 : (relation > 0) !== trap;
    [sizeA, sizeB] = aBig ? [3, 1] : [1, 3];
  }

  const parcel = (id: ParcelKind, size: Parcel["size"], weight: number): Parcel => ({ id, name: `§scale.${id}.name`, size, weight });
  const named = [parcel(first, sizeA, weightA), parcel(second, sizeB, weightB)];
  const things = shuffle(rng, spare === undefined ? named : [...named, parcel(spare, pick(rng, [1, 2, 3] as const), ri(rng, 2, 9))]);

  const words = {
    quay: "§scale.quay",
    seesaw: "§scale.seesaw",
    left: "§scale.left",
    right: "§scale.right",
    put: "§scale.put",
    take: "§scale.take",
    first: tier === 3 ? "§scale.firstNamed" : "§scale.first",
    down: "§scale.down",
    up: "§scale.up",
    level: "§scale.level",
    answers: "§scale.answers",
  };
  const misconception: Record<string, string> = {};
  let choices: { id: string; label: string }[];
  let correctId: string;
  let prompt: string;
  let vars: Ask["vars"] = {};

  if (tier === 3) {
    const g = FEMININE.includes(first) ? "f" : "m";
    choices = shuffle(rng, ["heavier", "lighter", "same"]).map((id) => ({ id, label: `§scale.${id}.${g}` }));
    correctId = relation > 0 ? "heavier" : relation < 0 ? "lighter" : "same";
    for (const c of choices) if (c.id !== correctId) misconception[c.id] = relation === 0 ? "missed-same" : c.id === "same" ? "said-same" : "swapped";
    prompt = "scale.finish";
    vars = { $a: `scale.${first}`, $A: `scale.${first}.cap`, $b: `scale.${second}` };
  } else {
    const heavy = ri(rng, 0, 1) === 0;
    // Buttons follow the quay order, so their place says nothing about the weight.
    choices = things.map((t) => ({ id: t.id as string, label: t.name }));
    if (tier === 2) choices.push({ id: "same", label: "§scale.same" });
    correctId = relation === 0 ? "same" : (relation > 0) === heavy ? first : second;
    for (const c of choices) {
      if (c.id === correctId) continue;
      misconception[c.id] = relation === 0 ? "missed-same" : c.id === "same" ? "said-same" : heavy ? "picked-lighter" : "picked-heavier";
    }
    // Whenever "same weight" is a button, the question offers it too.
    prompt = `scale.${heavy ? "heavier" : "lighter"}${tier === 2 ? "OrSame" : ""}`;
  }

  return {
    game: "seesaw",
    payload: {
      things,
      need: [first, second],
      tilt: TILT[tier - 1],
      choices,
      words,
    },
    correctId,
    options: choices,
    prompt,
    vars,
    title: "mea.seesaw",
    misconception,
  };
}
