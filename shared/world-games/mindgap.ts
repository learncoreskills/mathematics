import { pick, ri, byTier, type Ask, type Level } from "./common.js";
import { shuffle, type Rng } from "@learncoreskills/activity-kit";

// Mind the Gap (measuring with units, Metrovia): a worker has measured a harbour thing with paper clips, badly. The row
// has gaps or overlaps, so the worker's count may be one too small, one too big, or right by luck. The child slides the
// clips until they just touch, adds or takes off a clip, and tags the true length. All places are counted in quarters of
// a clip from the start of the thing. Tier 1: one gap or one overlap, lines at both ends. Tier 2: two mistakes of one
// kind, lines at both ends. Tier 3: gaps and overlaps mixed, no lines.

export const CLIP_STEPS = 4;
export const GAP_TAGS = 10;
export const GAP_MAX_CLIPS = 12;
export const GAP_THINGS = ["fish", "oar", "rope", "plank", "ladder"] as const;
export type GapThingKey = (typeof GAP_THINGS)[number];
export const GAP_FAULTS = ["overlap", "gap", "short", "past"] as const;

/** The true length minus the worker's count, then the rows that can give it. A row lists how far from touching each bad
 *  join is (quarter clips): above 0 a gap, below 0 an overlap. Every row ends at most half a clip from the thing's end. */
/** What the child must do after mending: add a clip, take one off, or neither. */
type Change = "add" | "take" | "same";
type Cases = Record<Change, readonly number[][]>;
const MORE: Record<Change, number> = { add: 1, take: -1, same: 0 };

const CASES: readonly [Cases, Cases, Cases] = [
  { add: [[4]], take: [[-2]], same: [[2], [-2]] },
  { add: [[2, 2], [1, 3]], take: [[-2, -2]], same: [[1, 1], [-1, -1]] },
  { add: [[3, 3, -2]], take: [[-2, -2, -2, 2]], same: [[2, -2], [1, -1]] },
];

/** How often each case comes: the worker's count is wrong in 14 rounds of 16. The two right counts are spread out and
 *  the others alternate, so no narrow run of the random stream always gives the same case. */
const MIX: readonly Change[] = ["add", "take", "add", "take", "same", "add", "take", "add", "take", "add", "take", "same", "add", "take", "add", "take"];

/** The clips' places after the clip `i` and every clip after it slide by `by`, kept in order and on the board. */
export function slide(clips: readonly number[], i: number, by: number, board: number): number[] {
  const at = clips[i];
  const before = clips[i - 1];
  const last = clips[clips.length - 1];
  if (at === undefined || before === undefined || last === undefined) return [...clips];
  const moved = Math.min(board - CLIP_STEPS - last, Math.max(before + 1 - at, by));
  return clips.map((old, j) => (j >= i ? old + moved : old));
}

/** What the child's row and tag are worth: the tag when the row is well laid, else the name of the fault. */
export function judgeRow(clips: readonly number[], len: number, tag: number): string {
  const steps = clips.slice(1).map((at, i) => at - clips[i]!);
  if (steps.some((s) => s < CLIP_STEPS)) return "overlap";
  if (steps.some((s) => s > CLIP_STEPS)) return "gap";
  const tail = clips.length * CLIP_STEPS;
  if (tail < len * CLIP_STEPS) return "short";
  if (tail > len * CLIP_STEPS) return "past";
  return String(tag);
}

export function mindGap(rng: Rng, l: Level): Ask {
  const len = byTier(l.tier, ri(rng, 4, 6), ri(rng, 5, 7), ri(rng, 6, 8));
  const thing = pick(rng, [...GAP_THINGS]);
  // The mistake usually makes the worker's count wrong: a clip is missing from the row, or one too many is in it.
  const change = pick(rng, [...MIX]);
  const flaws = shuffle(rng, pick(rng, [...byTier(l.tier, CASES[0], CASES[1], CASES[2])[change]]));
  const count = len - MORE[change];
  const joins = shuffle(
    rng,
    Array.from({ length: count - 1 }, (_, i) => i),
  ).slice(0, flaws.length);
  const clips = [0];
  for (let i = 0; i < count - 1; i++) clips.push(clips[i]! + CLIP_STEPS + (flaws[joins.indexOf(i)] ?? 0));

  const numbers = Array.from({ length: GAP_TAGS }, (_, i) => String(i + 1));
  const options = [...numbers.map((id) => ({ id, label: id })), ...GAP_FAULTS.map((id) => ({ id, label: `§mg.out.${id}` }))];
  const misconception: Record<string, string> = {};
  for (const id of GAP_FAULTS) misconception[id] = id;
  for (const id of numbers) if (Number(id) !== len) misconception[id] = Number(id) === count ? "worker" : "miscount";

  return {
    game: "mindgap",
    payload: {
      thing,
      name: `§mg.name.${thing}`,
      len,
      board: (len + 4) * CLIP_STEPS,
      clips,
      guides: byTier(l.tier, 2, 2, 0),
      tags: GAP_TAGS,
      words: {
        quay: "§mg.quay",
        worker: "§mg.worker",
        rule: "§mg.rule",
        how: "§mg.how",
        clip: "§mg.clip",
        left: "§mg.left",
        right: "§mg.right",
        add: "§mg.add",
        remove: "§mg.remove",
        reset: "§mg.reset",
        tags: "§mg.tags",
        tag: "§mg.tag",
      },
    },
    correctId: String(len),
    options,
    prompt: `mindgap.${thing}`,
    vars: {},
    title: "mea.mindgap",
    misconception,
  };
}
