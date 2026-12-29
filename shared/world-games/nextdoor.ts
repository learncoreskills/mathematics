import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Neighbour Houses (one more, one less, Counting Creek): a street of three houses whose numbers go up by one from left
// to right. One house has its number; the child puts number plates on the two empty ones.
// Tier 1: the middle house is numbered (1 to 9), with dots. Tier 2: the middle house, from 9 to 19, often at a ten.
// Tier 3: an end house is numbered, so one answer is built on the other (two more in a row, or two less), up to 20.

interface Street {
  /** The number of the left house; the three houses are first, first + 1, first + 2. */
  first: number;
  /** Which house shows its number: 0 left, 1 middle, 2 right. */
  given: number;
}

function rollStreet(rng: Rng, tier: number): Street {
  if (tier <= 1) return { first: ri(rng, 0, 8), given: 1 };
  // Tier 2: half the streets cross a ten (9-10-11 or 18-19-20).
  if (tier === 2) return { first: pick(rng, [8, 9, 18, ri(rng, 10, 17), ri(rng, 10, 17), ri(rng, 10, 17)]), given: 1 };
  return { first: pick(rng, [ri(rng, 0, 18), ri(rng, 7, 10), ri(rng, 17, 18)]), given: pick(rng, [0, 2]) };
}

/** The wrong plates that may lie on the path: one step past each end, then the look-alikes ten away. */
function spares(rng: Rng, { first }: Street, shown: number, size: number): number[] {
  const inStreet = [first, first + 1, first + 2];
  const fits = (n: number): boolean => n >= 0 && n <= 20 && !inStreet.includes(n);
  const near = shuffle(rng, [first - 1, first + 3].filter(fits));
  const far = shuffle(rng, [shown - 10, shown + 10, first - 2, first + 4].filter(fits));
  return [...new Set([...near, ...far])].slice(0, size);
}

export function nextDoor(rng: Rng, l: Level): Ask {
  const street = rollStreet(rng, l.tier);
  const houses = [0, 1, 2].map((i) => street.first + i);
  const shown = houses[street.given]!;
  const empty = [0, 1, 2].filter((i) => i !== street.given);
  const answer = empty.map((i) => houses[i]!);
  const plates = shuffle(rng, [...answer, ...spares(rng, street, shown, byTier(l.tier, 2, 3, 3))]);

  // Every way of putting two different plates on the two empty houses.
  const correctId = answer.join(">");
  const options = [{ id: correctId, label: answer.join(" , ") }];
  const misconception: Record<string, string> = {};
  for (const a of plates)
    for (const b of plates) {
      const id = `${String(a)}>${String(b)}`;
      if (a === b || id === correctId) continue;
      options.push({ id, label: `${String(a)} , ${String(b)}` });
      const put = [a, b];
      misconception[id] =
        a === answer[1] && b === answer[0]
          ? "swapped"
          : put.some((n, i) => Math.abs(n - answer[i]!) >= 8)
            ? "look-alike"
            : put.some((n, i) => n !== answer[i] && (n - shown) * (answer[i]! - shown) < 0)
              ? "wrong-way"
              : "skipped";
    }

  const prompt = street.given === 1 ? "nextboth" : street.given === 0 ? "nextmore" : "nextless";
  return {
    game: "nextdoor",
    payload: {
      plates,
      given: street.given,
      shown,
      dots: l.tier <= 1,
      words: {
        street: "§next.street",
        path: "§next.path",
        plate: "§next.plate",
        house: "§next.house",
        empty: "§next.empty",
        left: "§next.left",
        middle: "§next.middle",
        right: "§next.right",
        more: "§next.more",
      },
    },
    correctId,
    options,
    prompt,
    vars: { n: shown },
    title: "ns.nextdoor",
    misconception,
  };
}
