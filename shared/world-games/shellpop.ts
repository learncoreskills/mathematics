import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Shell Pair Pop (K): numbered shells lie on the beach and the child pops two that make 10. Some shells have no partner
// on the beach; the child then says which number such a shell needs.
// Tier 1 "pop": 3 pairs, each number also shown as pearls. Tier 2 "spare": 4 pairs and 1 lonely shell, numbers only.
// Tier 3 "one": 3 pairs, 1 or 2 lonely shells; the child says there are no more pairs, then names one partner.
// Tier 4 "all": 3 pairs, 2 or 3 lonely shells; the child names every partner.
// Answer: the popped pairs "1+9 3+7", then each named partner "8>2". Slips: "3&6", "early", "n8:3".

const MODES = ["pop", "spare", "one", "all"] as const;

const bySize = (a: number, b: number): number => a - b;

export function shellPop(rng: Rng, l: Level): Ask {
  const tier = Math.min(4, Math.max(1, l.tier));
  const mode = MODES[tier - 1]!;
  const pairCount = tier === 2 ? 4 : 3;
  const lonelyCount = tier === 1 ? 0 : tier === 2 ? 1 : tier === 3 ? ri(rng, 1, 2) : ri(rng, 2, 3);
  // A class k is the pair k and 10 - k. Each class is used once, so a lonely shell has no partner on the beach.
  const classes = shuffle(rng, tier === 1 ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5]);
  const pairs = classes.slice(0, pairCount);
  const lonely = classes.slice(pairCount, pairCount + lonelyCount).map((k) => (rng() < 0.5 ? k : 10 - k));
  const shells = shuffle(rng, [...pairs.flatMap((k) => [k, 10 - k]), ...lonely]);
  const inOrder = shells.filter((n) => lonely.includes(n));
  const asked = mode === "all" ? inOrder : mode === "one" ? [inOrder[ri(rng, 0, inOrder.length - 1)]!] : [];
  const correctId = [...[...pairs].sort(bySize).map((k) => `${k}+${10 - k}`), ...asked.map((n) => `${n}>${10 - n}`)].join(" ");

  const options = [{ id: correctId, label: correctId }];
  const misconception: Record<string, string> = {};
  const wrong = (id: string, label: string, tag: string): void => {
    if (misconception[id] !== undefined) return;
    misconception[id] = tag;
    options.push({ id, label });
  };
  const sorted = [...shells].sort(bySize);
  sorted.forEach((a, i) =>
    sorted.slice(i + 1).forEach((b) => {
      if (a + b !== 10) wrong(`${a}&${b}`, `${a} + ${b}`, a + b < 10 ? "under" : "over");
    }),
  );
  if (mode === "one" || mode === "all") wrong("early", "§sp.none", "early");
  for (const n of asked) {
    for (let g = 0; g <= 10; g++) {
      if (g !== 10 - n) wrong(`n${n}:${g}`, `${n}: ${g}`, g === n ? "same" : g < 10 - n ? "less" : "more");
    }
  }

  const word = (key: string): string => `§sp.${key}`;
  return {
    game: "shellpop",
    payload: {
      mode,
      shells,
      asked,
      words: {
        beach: word("beach"),
        shell: word("shell"),
        picked: word("picked"),
        popped: word("popped"),
        how: word(`how.${mode}`),
        none: word("none"),
        askBefore: word("ask.before"),
        askAfter: word("ask.after"),
        number: word("number"),
        make: word("make"),
        and: word("and"),
      },
    },
    correctId,
    options,
    prompt: `shellpop.${mode}`,
    vars: {},
    title: "op.shellpop",
    misconception,
  };
}
