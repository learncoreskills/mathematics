import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, opts, pick, ri, tagWrong, type Ask, type Level } from "./common.js";

// Story-strip mix-up: a routine strip is in order except for one picture. The child moves that one picture back.

/** A picture the screen draws itself (SVG): a green chrysalis hanging from a twig. Never shown as text. */
export const CHRYSALIS_DRAWING = "drawn-green-chrysalis-on-twig";

/** The pictures of each story, in their true order; the words are the strings `mx.<story>.<step>`. */
export const STORY_PICS: readonly (readonly string[])[] = [
  // tier 1: three pictures, everyday routines
  ["🐷", "🧼", "🧻"],
  ["🛁", "👕", "😴"],
  ["🧦", "👟", "🎀"],
  // tier 2: four pictures
  ["🍞", "🧀", "🥪", "😋"],
  ["🕳️", "🌰", "💧", "🌱"],
  ["⏰", "🥞", "🚌", "📚"],
  // tier 3: five pictures, longer and less familiar
  ["🥚", "🥣", "🔥", "🍓", "😋"],
  // there is no chrysalis emoji, so the screen draws that picture
  ["🥚🍃", "🥚🐛", "🐛🍃", CHRYSALIS_DRAWING, "🦋"],
  ["✏️", "✉️", "📮", "🚚", "📬"],
];

/** Each tier has its own stories, so a higher tier is never a story already solved. */
const STORIES_PER_TIER = 3;

/** The strip after the picture at `from` is taken out and put at place `to`. */
export function moveFrame<T>(strip: readonly T[], from: number, to: number): T[] {
  const out = [...strip];
  const [frame] = out.splice(from, 1);
  out.splice(to, 0, frame!);
  return out;
}

/** Tier 1: 3 pictures. Tier 2: 4 pictures. Tier 3: 5 pictures, the mixed-up one at least two places off. */
export function mixup(rng: Rng, l: Level): Ask {
  const story = byTier(l.tier, 0, 1, 2) * STORIES_PER_TIER + ri(rng, 0, STORIES_PER_TIER - 1);
  const count = STORY_PICS[story]!.length;
  const nearest = byTier(l.tier, 1, 1, 2);
  const ids = Array.from({ length: count }, (_, i) => String(i));
  const answer = ids.join(",");

  const starts = new Set<string>();
  ids.forEach((_, from) =>
    ids.forEach((__, to) => {
      if (Math.abs(from - to) >= nearest)starts.add(moveFrame(ids, from, to).join(","));
    }),
  );
  const start = pick(rng, [...starts]).split(",");

  // every strip one move can make, and whether it can be made by moving a picture that really is mixed up
  const moves: { frame: string; result: string }[] = [];
  start.forEach((frame, from) =>
    start.forEach((_, to) => {
      if (from !== to) moves.push({ frame, result: moveFrame(start, from, to).join(",") });
    }),
  );
  const culprits = new Set(moves.filter((m) => m.result === answer).map((m) => m.frame));
  const slips = new Map<string, string>();
  for (const { frame, result } of moves) {
    if (result === answer || result === start.join(",")) continue;
    if (culprits.has(frame)) slips.set(result, "wrongSpot");
    else if (!slips.has(result)) slips.set(result, "wrongFrame");
  }

  const ask: Ask = {
    game: "mixup",
    payload: {
      frames: start.map((id) => ({ id, pic: STORY_PICS[story]![Number(id)]!, label: `§mx.${story}.${id}` })),
      words: { strip: "§mx.strip", here: "§mx.here", first: "§mx.first", next: "§mx.next", last: "§mx.last", pick: "§mx.pick", place: "§mx.place", check: "§mx.check" },
    },
    correctId: answer,
    options: opts([answer, ...slips.keys()]),
    prompt: "mixup",
    vars: { $story: `mx.${story}.title` },
    title: "tim.mixup",
  };
  return tagWrong(ask, [...slips]);
}
