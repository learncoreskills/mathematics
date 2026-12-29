import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Door = { id: string; text: string };
type Payload = { whole: number; parts: string[]; doors: Door[] };

/** Reads "a + b = c", "c = a − b" and so on: is it true, what are its three numbers, is it a subtraction? */
function read(text: string): { holds: boolean; numbers: number[]; minus: boolean } {
  const sides = text.split(" = ");
  const sum = sides.find((s) => s.includes(" "))!;
  const result = Number(sides.find((s) => !s.includes(" ")));
  const [a, sign, b] = sum.split(" ") as [string, string, string];
  const value = sign === "+" ? Number(a) + Number(b) : Number(a) - Number(b);
  return { holds: value === result, numbers: [Number(a), Number(b), result], minus: sign === "−" };
}

describe("think-add-to-subtract", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "think-add-to-subtract" }).failures).toEqual([]);
  });

  it("opens exactly the true facts that use the three triangle numbers", () => {
    for (const tier of [1, 2, 3]) {
      const counts = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { whole, parts, doors } = q["payload"] as Payload;
        const known = Number(parts.find((p) => p !== "?"));
        const family = [known, whole - known, whole].sort((a, b) => a - b).join();
        const right = doors.filter((d) => {
          const f = read(d.text);
          return f.holds && [...f.numbers].sort((a, b) => a - b).join() === family;
        });
        expect(q.correctId).toBe(right.map((d) => d.id).join(","));
        expect(right.some((d) => read(d.text).minus)).toBe(true);
        expect(doors.some((d) => read(d.text).minus && !right.includes(d))).toBe(true);
        expect(doors.length).toBe(tier === 1 ? 4 : 6);
        expect(new Set(doors.map((d) => d.text)).size).toBe(doors.length);
        expect(whole).toBeLessThanOrEqual(20);
        expect(whole - known).not.toBe(known);
        counts.add(right.length);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
      }
      expect(counts.size).toBe(3);
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 7);
      for (const lang of ["en", "fr"] as const) {
        expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toContain("undefined");
      }
    }
  });
});
