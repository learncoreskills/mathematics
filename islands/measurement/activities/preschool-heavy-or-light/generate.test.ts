import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Thing = { id: string; size: number; start: number; slide: number };
type Roof = { job: "lighter" | "heavier"; things: Thing[] };

const rounds = (tier: number) =>
  Array.from({ length: 200 }, (_, i) => {
    const q = activity.generateQuestion(tier, i + 1);
    return { q, roofs: (q["payload"] as { roofs: Roof[] }).roofs };
  });

/** The answer a child would give by always following one rule. */
const by = (roofs: Roof[], rule: (a: Thing, b: Thing, job: Roof["job"]) => boolean): string =>
  roofs.map((r) => (rule(r.things[0]!, r.things[1]!, r.job) ? r.things[0]! : r.things[1]!).id).join(",");

describe("preschool-heavy-or-light", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-heavy-or-light" }).failures).toEqual([]);
  });

  it("takes the short slide for heavier and the long slide for lighter", () => {
    for (const tier of [1, 2, 3]) {
      for (const { q, roofs } of rounds(tier)) {
        const right = by(roofs, (a, b, job) => (job === "lighter" ? a.slide > b.slide : a.slide < b.slide));
        expect(q.correctId).toBe(right);
        expect(activity.validateAnswer(q, right).correct).toBe(true);
        expect(new Set(roofs.map((r) => r.job)).size).toBe(2);
        for (const t of roofs.flatMap((r) => r.things)) expect(t.start + t.slide).toBeLessThanOrEqual(320);
      }
    }
  });

  it("is not won by a shortcut", () => {
    const lazy: ((a: Thing, b: Thing, job: Roof["job"]) => boolean)[] = [
      () => true,
      () => false,
      (a, b) => a.slide > b.slide,
      (a, b) => a.slide < b.slide,
    ];
    for (const tier of [1, 2, 3]) {
      const all = rounds(tier);
      for (const rule of lazy) expect(all.filter(({ q, roofs }) => by(roofs, rule) === q.correctId).length).toBeLessThan(100);
    }
    // Size never wins from tier 2.
    for (const tier of [2, 3])
      for (const { q, roofs } of rounds(tier)) {
        expect(by(roofs, (a, b, job) => (job === "heavier") === a.size > b.size)).not.toBe(q.correctId);
        expect(by(roofs, (a, b, job) => (job === "heavier") === a.size < b.size)).not.toBe(q.correctId);
      }
  });

  it("never changes a thing's weight in a round, and starts both on one line", () => {
    for (const tier of [1, 2, 3]) {
      for (const { roofs } of rounds(tier)) {
        const things = roofs.flatMap((r) => r.things);
        expect(new Set(things.map((t) => t.id)).size).toBe(things.length);
        for (const r of roofs) expect(r.things[0]!.start).toBe(r.things[1]!.start);
      }
    }
  });

  it("speaks English and French", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(3, seed);
      for (const lang of ["en", "fr"] as const) expect(JSON.stringify(activity.toPresentation!(q, lang))).not.toMatch(/undefined|§/);
    }
  });
});
