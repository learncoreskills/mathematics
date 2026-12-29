import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeMirror, mirrorGiven, mirrorHalves, mirrorSlips, type MirrorKind, type MirrorMode } from "../../../../shared/world-games/mirrordomino";
import activity from "./index";

interface Payload {
  mode: MirrorMode;
  kind: MirrorKind;
  given: number;
}

const roll = (tier: number, seed: number) => activity.generateQuestion(tier, seed);
const MODES = [[1, "pips"], [2, "plain"], [3, "chain"]] as const;

/** The two numbers that solve a domino, worked out from the printed number alone. */
const solution = ({ mode, kind, given }: Payload): [number, number] => {
  if (mode === "chain") return kind === "double" ? [given + given, given * 4] : [given / 2, given / 4];
  return kind === "double" ? [given, given + given] : [given / 2, given / 2];
};

describe("double-mirror-dominoes", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "double-mirror-dominoes" }).failures).toEqual([]);
  });

  it("asks doubles and halves of every case in each tier, within 20", () => {
    for (const [tier, mode] of MODES) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = roll(tier, seed);
        const p = q["payload"] as Payload;
        expect(p.mode).toBe(mode);
        const numbers = [p.given, ...solution(p)];
        for (const n of numbers) expect(Number.isInteger(n) && n >= 2 && n <= 20).toBe(true);
        seen.add(`${p.kind}:${p.given}`);
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const slip of mirrorSlips(p.mode, p.kind)) expect(activity.validateAnswer(q, slip).correct).toBe(false);
      }
      expect(seen.size).toBe(mirrorHalves(tier).length * 2);
    }
  });

  it("accepts only the pair of numbers that solves the domino", () => {
    for (const [tier, mode] of MODES) {
      for (const kind of ["double", "half"] as const) {
        for (const h of mirrorHalves(tier)) {
          const given = mirrorGiven(mode, kind, h);
          const [a, b] = solution({ mode, kind, given });
          const reached = new Set<string>();
          for (let x = 1; x <= 20; x++) {
            for (let y = 1; y <= 20; y++) {
              const verdict = judgeMirror(mode, kind, given, x, y);
              expect(verdict === "right").toBe(x === a && y === b);
              reached.add(verdict);
            }
          }
          expect([...reached].sort()).toEqual(["right", ...mirrorSlips(mode, kind)].sort());
        }
      }
    }
  });

  it("names the usual slips", () => {
    expect(judgeMirror("plain", "double", 7, 7, 7)).toBe("onehalf");
    expect(judgeMirror("plain", "half", 14, 6, 8)).toBe("uneven");
    expect(judgeMirror("chain", "double", 3, 6, 6)).toBe("stop");
    expect(judgeMirror("chain", "half", 16, 8, 8)).toBe("stop");
  });

  it("speaks English and French", () => {
    for (const [tier] of MODES) {
      for (let seed = 1; seed <= 20; seed++) {
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(roll(tier, seed), lang).presentation)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
