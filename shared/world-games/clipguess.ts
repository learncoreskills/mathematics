import { pick, ri, byTier, type Ask, type Level } from "./common.js";
import type { Rng } from "@learncoreskills/activity-kit";

// Clip Guess (estimate, then measure, Metrovia): the child plants a flag on a guess of how many paper clips long a harbour
// thing is, then lays clips along it, counts them and sees how close the flag was. Tier 1: one clip lies under the start of
// the thing. Tier 2: the one clip lies apart, at the other side. Tier 3: no single clip, only another thing whose length in
// clips is told. The picture's size changes from question to question, so the width on screen never gives the length.

export const CLIP_MAX = 14;
/** A guess this close to the true length counts as a good guess. */
export const CLIP_NEAR = 1;
export const CLIP_THINGS = ["fish", "oar", "rope", "plank", "ladder"] as const;
export type ClipThingKey = (typeof CLIP_THINGS)[number];
export const CLIP_FAULTS = ["short", "past", "low", "high"] as const;

/** What the child's flag, row and count are worth: the length when all three are good, else the slip. */
export function judgeClips(guess: number, laid: number, found: number, len: number): string {
  if (laid < len) return "short";
  if (laid > len) return "past";
  if (found !== len) return String(found);
  if (guess < len - CLIP_NEAR) return "low";
  if (guess > len + CLIP_NEAR) return "high";
  return String(len);
}

export function clipGuess(rng: Rng, l: Level): Ask {
  const len = byTier(l.tier, ri(rng, 2, 8), ri(rng, 4, 11), ri(rng, 5, 12));
  const thing = pick(rng, [...CLIP_THINGS]);
  const other = pick(rng, CLIP_THINGS.filter((t) => t !== thing));
  const known = byTier(l.tier, 0, 0, ri(rng, 2, 4));

  const numbers = Array.from({ length: CLIP_MAX }, (_, i) => String(i + 1));
  const options = [...numbers.map((id) => ({ id, label: id })), ...CLIP_FAULTS.map((id) => ({ id, label: `§cg.out.${id}` }))];
  const misconception: Record<string, string> = {};
  for (const id of CLIP_FAULTS) misconception[id] = id;
  for (const id of numbers) if (Number(id) !== len) misconception[id] = "miscount";

  return {
    game: "clipguess",
    payload: {
      thing,
      name: `§cg.name.${thing}`,
      len,
      /** Screen pixels for one clip. */
      size: pick(rng, [30, 38, 46]),
      /** Where the one clip to look at lies: under the thing, apart, or not shown (a known thing instead). */
      sample: byTier(l.tier, "under", "apart", "none"),
      known,
      knownThing: other,
      knownName: `§cg.name.${other}`,
      words: {
        quay: "§cg.quay",
        one: "§cg.one",
        clips: "§cg.clips",
        guess: "§cg.guess",
        flag: "§cg.flag",
        plant: "§cg.plant",
        myflag: "§cg.myflag",
        lay: "§cg.lay",
        layone: "§cg.layone",
        take: "§cg.take",
        count: "§cg.count",
        tag: "§cg.tag",
      },
    },
    correctId: String(len),
    options,
    prompt: `clipguess.${thing}`,
    vars: {},
    title: "mea.clipguess",
    misconception,
  };
}
