import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, tagWrong, uniqOpts, type Ask, type Level } from "./common.js";

/**
 * Picnic Plates: several friends each hold a number card, and the child shares acorns from one pile until every plate
 * holds exactly its number. The answer is the count on each plate, in plate order (`3,7,5`).
 */
export const PICNIC_FRIENDS = { bear: "🐻", rabbit: "🐰", fox: "🦊", squirrel: "🐿️", mouse: "🐭" } as const;

export type PicnicFriend = keyof typeof PICNIC_FRIENDS;

export interface PicnicPlate {
  want: number;
  /** Acorns already on the plate when the game opens. */
  start: number;
}

/** `count` different numbers between `lo` and `hi`. */
const distinct = (rng: Rng, lo: number, hi: number, count: number): number[] => shuffle(rng, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, count);

/** Tier 1: two plates to 5, dots on the cards. Tier 2: three plates to 10. Tier 3: a teen number, and two plates already begun. */
function plates(rng: Rng, tier: number): PicnicPlate[] {
  if (tier <= 2) return distinct(rng, tier <= 1 ? 1 : 2, tier <= 1 ? 5 : 10, byTier(tier, 2, 3, 3)).map((want) => ({ want, start: 0 }));
  const small = distinct(rng, 3, 10, 2);
  const teen = ri(rng, 11, 20);
  // One small plate starts with too many; one other plate starts part full.
  const over = pick(rng, [0, 1]);
  const part = pick(rng, [1 - over, 2]);
  return shuffle(
    rng,
    [...small, teen].map((want, i) => ({ want, start: i === over ? want + ri(rng, 1, 3) : i === part ? ri(rng, 1, want - 1) : 0 })),
  );
}

export function picnic(rng: Rng, { tier }: Level): Ask {
  const list = plates(rng, tier);
  const friends = shuffle(rng, Object.keys(PICNIC_FRIENDS) as PicnicFriend[]).slice(0, list.length);
  const cap = byTier(tier, 8, 12, 20);
  const wants = list.map((p) => p.want);
  const correct = wants.join(",");

  // Slips worth naming: one plate off by one or two, every plate off by one, cards mixed up, nothing changed.
  const slips = new Map<string, string>();
  const note = (counts: number[], tag: string): void => {
    const id = counts.join(",");
    if (id !== correct && !slips.has(id) && counts.every((n) => n >= 0 && n <= cap)) slips.set(id, tag);
  };
  const tagOf = (counts: number[]): string => {
    const over = counts.some((n, i) => n > wants[i]!);
    const under = counts.some((n, i) => n < wants[i]!);
    return over && under ? "mixed" : over ? "too-many" : "too-few";
  };
  note(list.map((p) => p.start), "unchanged");
  for (const turn of [1, 2]) note(wants.map((_, i) => wants[(i + turn) % wants.length]!), "swapped");
  note([wants[1]!, wants[0]!, ...wants.slice(2)], "swapped");
  wants.forEach((_, plate) => {
    for (const off of [-1, 1, -2, 2]) {
      const counts = wants.map((n, i) => (i === plate ? n + off : n));
      note(counts, tagOf(counts));
    }
  });
  for (let mask = 0; mask < 1 << wants.length; mask++) {
    const counts = wants.map((n, i) => n + ((mask >> i) & 1 ? 1 : -1));
    note(counts, tagOf(counts));
  }

  const question: Ask = {
    game: "picnic",
    payload: {
      plates: list.map((p, i) => {
        const friend = friends[i]!;
        return {
          face: PICNIC_FRIENDS[friend],
          want: p.want,
          start: p.start,
          words: {
            plate: `§picnic.plate.${friend}`,
            card: `§picnic.card.${friend}`,
            add: `§picnic.add.${friend}`,
            take: `§picnic.take.${friend}`,
          },
        };
      }),
      dots: tier <= 1,
      cap,
      words: { say: "§picnic.say", added: "§picnic.added", taken: "§picnic.taken", check: "§picnic.check" },
    },
    correctId: correct,
    options: uniqOpts([correct, ...slips.keys()]),
    prompt: tier >= 3 ? "picnic.started" : "picnic",
    vars: {},
    title: "ns.picnic",
  };
  return tagWrong(question, [...slips.entries()]);
}
