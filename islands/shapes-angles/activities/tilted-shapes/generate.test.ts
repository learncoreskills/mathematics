import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { START, posePoints, press, samePose, type Pose, type PosterShape } from "../../../../shared/world-games/shapeposter";
import activity from "./index";

type Payload = { shape: PosterShape; toys: { kind: string }[]; frames: number; knobs: string[]; wonks: number[] };

/** The angle at every corner, in degrees. */
function angles(points: [number, number][]): number[] {
  return points.map(([x, y], i) => {
    const [ax, ay] = points[(i + points.length - 1) % points.length]!;
    const [bx, by] = points[(i + 1) % points.length]!;
    const cos = ((ax - x) * (bx - x) + (ay - y) * (by - y)) / (Math.hypot(ax - x, ay - y) * Math.hypot(bx - x, by - y));
    return (Math.acos(cos) * 180) / Math.PI;
  });
}

const every = (): Pose[] =>
  [0, 1, 2, 3, 4, 5].flatMap((turn) => [0, 1, 2].flatMap((long) => [0, 1].map((big) => ({ turn, long, big, trap: 0 }))));

describe("tilted-shapes", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "tilted-shapes" }).failures).toEqual([]);
  });

  it("puts exactly one right shape in the box, and asks for more pictures in later tiers", () => {
    const seen = new Set<string>();
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        seen.add(`${tier}${p.shape}`);
        const family = p.shape === "rect" ? ["rect", "square"] : ["hex", "bentHex"];
        expect(p.toys.filter((t) => family.includes(t.kind)).map((t) => t.kind)).toEqual([p.shape]);
        expect(p.frames).toBe(tier + 2);
        expect(p.knobs.includes("trap")).toBe(tier > 1);
        expect(p.wonks).toHaveLength(tier === 3 ? p.frames : 0);
        expect(p.wonks.every((w) => w === 1 || w === -1)).toBe(true);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, "broke_lean").correct).toBe(false);
      }
    }
    expect(seen.size).toBe(6);
  });

  it("keeps every whole pose the named shape and makes every spoiled pose a different one", () => {
    for (const pose of every()) {
      expect(angles(posePoints("rect", pose)).every((a) => Math.abs(a - 90) < 0.5)).toBe(true);
      expect(posePoints("hex", pose)).toHaveLength(6);
      for (const trap of [-1, 1]) {
        expect(angles(posePoints("rect", { ...pose, trap })).every((a) => Math.abs(a - 90) > 25)).toBe(true);
        expect(posePoints("hex", { ...pose, trap })).toHaveLength(6 + trap);
      }
      for (const [x, y] of [...posePoints("rect", pose), ...posePoints("hex", pose)]) expect(Math.hypot(x, y)).toBeLessThan(45);
    }
  });

  it("knows which poses look alike", () => {
    expect(samePose("hex", START, { ...START, turn: 2 })).toBe(true);
    for (const shape of ["rect", "hex"] as const) {
      expect(samePose(shape, START, press(START, "long"))).toBe(false);
      expect(samePose(shape, START, press(START, "big"))).toBe(false);
      expect(samePose(shape, START, press(START, "turn"))).toBe(false);
      const poses = [0, 1, 2, 3, 4].map((turn) => ({ ...START, long: 1, turn }));
      poses.forEach((a, i) => poses.forEach((b, j) => expect(samePose(shape, a, b)).toBe(i === j)));
    }
  });

  it("brings the trap knob back to a whole shape within two presses", () => {
    expect(press({ ...START, trap: -1 }, "trap").trap).toBe(0);
    expect(press(press({ ...START, trap: 1 }, "trap"), "trap").trap).toBe(0);
  });

  it("speaks French with every word filled in", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const fr = activity.toPresentation!(activity.generateQuestion(tier, seed), "fr").presentation;
        expect(JSON.stringify(fr)).not.toMatch(/undefined|NaN|§/);
      }
    }
  });
});
