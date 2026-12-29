import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { PATH_PIECES, PATH_TOP, judgePath, pathHeight, solvePath, type PathForm, type PathRequest } from "../../../../shared/world-games/pathbuild.js";
import activity from "./index";

type Scene = PathRequest & { palette: PathForm[] };

const sceneOf = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, scene: (activity.toPresentation!(q, "en").presentation as unknown as { scene: Scene }).scene };
};

describe("syllabus-g1-straight-and-curved-lines", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-straight-and-curved-lines" }).failures).toEqual([]);
  });

  it("can always be built, and only a road that matches is accepted", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, scene } = sceneOf(tier, seed);
        const road = solvePath(scene.palette, scene)!;
        expect(road, `${tier}/${seed}`).toBeDefined();
        expect(road.filter((f) => PATH_PIECES[f].kind === "straight").length).toBe(scene.straight);
        expect(road.filter((f) => PATH_PIECES[f].kind === "curved").length).toBe(scene.curved);
        expect(pathHeight(scene.start, road)).toBe(scene.goal);
        for (let i = 1; i <= road.length; i++) {
          const h = pathHeight(scene.start, road.slice(0, i));
          expect(h >= 0 && h <= PATH_TOP).toBe(true);
        }
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const slip of ["manycurved", "manystraight"]) expect(activity.validateAnswer(q, slip).correct).toBe(false);
        expect(scene.straight).toBeGreaterThan(0);
        expect(scene.curved).toBeGreaterThan(0);
      }
    }
  });

  it("gets harder by tier and varies what is asked", () => {
    for (const tier of [1, 2, 3]) {
      const counts = new Set<number>();
      const firsts = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const { scene } = sceneOf(tier, seed);
        counts.add(scene.straight);
        if (scene.first !== undefined) firsts.add(scene.first);
        expect(scene.straight + scene.curved).toBe(tier + 2);
        if (tier === 1) expect(scene.goal).toBe(scene.start);
        if (tier === 2) expect(scene.goal).not.toBe(scene.start);
      }
      expect(counts.size).toBeGreaterThan(1);
      expect(firsts.size).toBe(tier === 3 ? 2 : 0);
    }
  });

  it("names the slip: wrong kind, wrong first piece, wrong end", () => {
    const want: PathRequest = { straight: 2, curved: 1, start: 0, goal: 1 };
    expect(judgePath(["up", "flat", "arch"], want)).toBe("right");
    expect(judgePath(["up", "arch", "arch"], want)).toBe("manycurved");
    expect(judgePath(["up", "flat", "flat"], want)).toBe("manystraight");
    expect(judgePath(["flat", "flat", "arch"], want)).toBe("height");
    expect(judgePath(["up", "flat", "arch"], { ...want, first: "curved" })).toBe("first");
    expect(judgePath(["up"], want)).toBe("missing");
  });
});
