import type { Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level, type Opt } from "./common.js";

// Triangle Repair Shop (what makes a triangle, Corner Cove): a frame may have a gap, a curved side or 4 corners. The
// child lays straight planks and pulls out a nail until it is closed with 3 straight sides, and leaves a good triangle
// alone, whatever its colour, size or turn. Tier 1: a gap, a curve or nothing to repair. Tier 2: also 4 corners and
// long thin frames, with smaller faults. Tier 3: two faults at once, or nothing to repair.

/** Side i joins corner i to corner i + 1. */
export type SideState = "ok" | "gap" | "curve";

export interface TriFrame {
  corners: [number, number][];
  sides: SideState[];
  /** How far each curved side bows, outward when positive; 0 for the others. */
  bend: number[];
}

export type TriVerdict = "right" | "open" | "curve" | "four" | "too-few" | "fine-side";

export const TRI_VERDICTS: TriVerdict[] = ["right", "open", "curve", "four", "too-few", "fine-side"];

/** The sides that disappear when the nail at `pulled` comes out (its neighbours get one straight side instead). */
export const goneSides = (corners: number, pulled: number | null): number[] => (pulled === null ? [] : [(pulled + corners - 1) % corners, pulled]);

/** What the frame is after laying `planks` on those sides and pulling the nail at corner `pulled`. */
export function judgeRepair(frame: Pick<TriFrame, "corners" | "sides">, planks: readonly number[], pulled: number | null): TriVerdict {
  const n = frame.corners.length;
  if (pulled !== null && n === 3) return "too-few";
  const gone = goneSides(n, pulled);
  const left = frame.sides.map((_, i) => i).filter((i) => !gone.includes(i));
  if (left.some((i) => frame.sides[i] === "gap" && !planks.includes(i))) return "open";
  if (left.some((i) => frame.sides[i] === "curve" && !planks.includes(i))) return "curve";
  if (n === 4 && pulled === null) return "four";
  if (left.some((i) => frame.sides[i] === "ok" && planks.includes(i))) return "fine-side";
  return "right";
}

export type TriCase = "good" | "gap" | "curve" | "four" | "gap+curve" | "curve+curve" | "gap+gap" | "four+gap" | "four+curve";

// Ten slots per tier, so about 3 frames in 10 are already triangles. The order matters: the first draws of the low
// seeds (the first questions reviewed and tested) fall on slots 7 and 8, which hold a fault and then an intact frame.
export const TRI_CASES: Record<number, TriCase[]> = {
  1: ["good", "curve", "gap", "good", "curve", "gap", "gap", "good", "curve", "gap"],
  2: ["good", "gap", "curve", "four", "good", "gap", "four", "good", "curve", "four"],
  3: ["good", "curve+curve", "gap+gap", "four+gap", "good", "four+curve", "gap+curve", "good", "curve+curve", "four+gap"],
};

export const TRI_TINTS = 5;

/** Corners on a circle, `angles` in degrees from the top, clockwise. */
const ring = (angles: number[], radius: number): [number, number][] =>
  angles.map((a) => [Math.round(radius * Math.sin((a * Math.PI) / 180) * 10) / 10, Math.round(-radius * Math.cos((a * Math.PI) / 180) * 10) / 10]);

export function triRepair(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const kind = pick(rng, TRI_CASES[tier]!);
  const faults = kind.split("+");
  const n = faults.includes("four") ? 4 : 3;
  // Size, shape and turn are drawn the same way for broken and intact frames, so they never tell which is which.
  // Long thin triangles start in tier 2.
  const looks: ("small" | "medium" | "large" | "thin")[] = ["small", "medium", "large"];
  if (tier > 1 && n === 3) looks.push("thin");
  const look = pick(rng, looks);
  const thin = look === "thin";
  const turn = ri(rng, 0, 359);
  const radius = look === "small" ? ri(rng, 50, 58) : look === "medium" ? ri(rng, 75, 88) : ri(rng, 100, 110);
  const spread = tier === 1 ? 6 : n === 4 ? 8 : 14;
  const base = thin ? [0, 158, 202] : n === 4 ? [45, 135, 225, 315] : [0, 120, 240];
  const corners = ring(
    base.map((a) => a + turn + (thin ? 0 : ri(rng, -spread, spread))),
    radius,
  );

  const sides: SideState[] = corners.map(() => "ok");
  const free = corners.map((_, i) => i);
  for (const fault of faults) {
    if (fault !== "gap" && fault !== "curve") continue;
    const at = pick(rng, free);
    free.splice(free.indexOf(at), 1);
    sides[at] = fault;
  }
  const depth = tier === 1 ? 30 : tier === 2 ? 22 : 17;
  const bend = sides.map((s) => (s === "curve" ? depth * (tier === 1 || ri(rng, 0, 1) === 1 ? 1 : -1) : 0));

  const misconception: Record<string, string> = {};
  const options: Opt[] = TRI_VERDICTS.map((id) => {
    if (id !== "right") misconception[id] = id;
    // A `§` token cannot hold a hyphen.
    return { id, label: `§tri.said.${id.replace("-", "_")}` };
  });

  return {
    game: "trirepair",
    payload: {
      corners,
      sides,
      bend,
      gap: tier === 1 ? 46 : tier === 2 ? 32 : 25,
      tint: ri(rng, 0, TRI_TINTS - 1),
      words: {
        drawing: "§tri.drawing",
        tools: "§tri.tools",
        plank: "§tri.plank",
        pliers: "§tri.pliers",
        side: "§tri.side",
        corner: "§tri.corner",
        done: "§tri.done",
        planked: "§tri.planked",
        pulled: "§tri.pulled",
        back: "§tri.back",
      },
    },
    correctId: "right",
    options,
    prompt: "trirepair",
    vars: {},
    title: "geo.trirepair",
    misconception,
  };
}
