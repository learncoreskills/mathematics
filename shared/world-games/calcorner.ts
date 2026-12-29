import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, opts, pick, ri, type Ask, type Level } from "./common.js";

// Calendar Corner: name the day of a sticker on the wall calendar, seen from today.
// Tier 1: two weeks, today ringed, two stickers. Tier 2: three weeks, three stickers, days may run onto another
// row and a sticker may be on another day. Tier 3: no ring. One sentence ("Yesterday we flew a kite") tells where today is; then name the other stickers,
// some of which may be on another day altogether.

export type CalWord = "yesterday" | "today" | "tomorrow" | "other";

export const CAL_EVENTS: { id: string; pic: string }[] = [
  { id: "kite", pic: "🪁" },
  { id: "camel", pic: "🐪" },
  { id: "drum", pic: "🥁" },
  { id: "picnic", pic: "🧺" },
  { id: "paint", pic: "🎨" },
  { id: "castle", pic: "🏰" },
];

const WORD: Record<number, CalWord> = { [-2]: "other", [-1]: "yesterday", 0: "today", 1: "tomorrow", 2: "other" };

export function calCorner(rng: Rng, l: Level): Ask {
  const tier = byTier<1 | 2 | 3>(l.tier, 1, 2, 3);
  const size = tier === 1 ? 14 : 21;

  let offsets: number[];
  let clue = 0;
  if (tier === 2) {
    // Sometimes exactly yesterday, today and tomorrow; otherwise one of them gives way to another day,
    // so the last sticker can never be named by elimination.
    const near = shuffle(rng, [-1, 0, 1]);
    offsets = shuffle(rng, pick(rng, [false, true, true]) ? [near[0]!, near[1]!, pick(rng, [-2, 2])] : near);
  } else if (tier === 3) {
    clue = pick(rng, [-1, 1]);
    const rest = [-2, -1, 0, 1, 2].filter((o) => o !== clue);
    let two: number[];
    do two = shuffle(rng, rest).slice(0, 2);
    while (two.every((o) => Math.abs(o) === 2));
    offsets = shuffle(rng, [clue, ...two]);
  } else {
    offsets = shuffle(rng, [-1, 0, 1]).slice(0, 2);
  }
  const events = shuffle(rng, CAL_EVENTS).slice(0, offsets.length);
  // Cells run Monday to Sunday. Today is drawn after the shuffles: the very first draws of neighbouring
  // seeds are too alike, which left today on one square. Tier 1 stays inside a row; tiers 2 and 3 often
  // sit at the start or end of a row (6, 7, 13, 14), and otherwise anywhere with two days on each side.
  const today =
    tier === 1
      ? 7 * ri(rng, 0, 1) + ri(rng, 1, 5)
      : pick(rng, [true, false])
        ? pick(rng, [6, 7, 13, 14])
        : ri(rng, 2, 18);
  const first = ri(rng, 1, 8);
  const stickers = events.map((e, i) => {
    const isClue = tier === 3 && offsets[i] === clue;
    return {
      id: e.id,
      pic: e.pic,
      cell: today + offsets[i]!,
      name: `§cal.ev.${e.id}`,
      clue: isClue ? `§cal.s.${e.id}.${WORD[clue]!}` : "",
      says: {
        yesterday: `§cal.s.${e.id}.yesterday`,
        today: `§cal.s.${e.id}.today`,
        tomorrow: `§cal.s.${e.id}.tomorrow`,
        other: "§cal.w.other",
      },
    };
  });

  // The stickers the child has to name, with their right words.
  const asked = stickers.map((s, i) => ({ id: s.id, word: WORD[offsets[i]!]!, fixed: s.clue !== "" })).filter((s) => !s.fixed);
  const words: CalWord[] = tier === 1 ? ["yesterday", "today", "tomorrow"] : ["yesterday", "today", "tomorrow", "other"];
  let combos: CalWord[][] = [[]];
  for (let i = 0; i < asked.length; i++) combos = combos.flatMap((c) => words.map((w) => [...c, w]));

  // Tier 3 ring slips: on the clue sticker itself, or one step the wrong way from it.
  const rings = tier === 3 ? [today, today + clue, today + 2 * clue] : [today];
  const encode = (ring: number, given: CalWord[]): string =>
    [...(tier === 3 ? [`ring=${ring}`] : []), ...asked.map((s, i) => `${s.id}=${given[i]!}`)].join(",");
  const correct = encode(
    today,
    asked.map((s) => s.word),
  );
  const misconception: Record<string, string> = {};
  for (const ring of rings) {
    for (const given of combos) {
      const id = encode(ring, given);
      if (id === correct) continue;
      const at = asked.findIndex((s, i) => given[i] !== s.word);
      if (ring !== today) misconception[id] = clue < 0 ? "ringAfter" : "ringBefore";
      else {
        const pair = [asked[at]!.word, given[at]!];
        misconception[id] = pair.includes("other") ? "far" : pair.includes("today") ? "now" : "swap";
      }
    }
  }

  return {
    game: "calcorner",
    payload: {
      dates: Array.from({ length: size }, (_, i) => first + i),
      heads: [0, 1, 2, 3, 4, 5, 6].map((i) => `§day.${i}`),
      // -1: no ring yet, the child places it.
      ring: tier === 3 ? -1 : today,
      stickers,
      choices: words.map((w) => ({ id: w, name: `§cal.w.${w}` })),
      words: Object.fromEntries(["lang", "day", "ringed", "listen", "when", "tapDay", "calendar"].map((k) => [k, `§cal.u.${k}`])),
    },
    correctId: correct,
    options: opts([correct, ...Object.keys(misconception)]),
    prompt: tier === 1 ? "calStrip" : tier === 2 ? "calMonth" : "calClue",
    vars: tier === 3 ? { $clue: stickers.find((s) => s.clue !== "")!.clue.slice(1) } : {},
    misconception,
    title: "tim.calcorner",
  };
}
