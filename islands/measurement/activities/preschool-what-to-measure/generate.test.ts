import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { jobStrings, vesselAsks } from "../../../../shared/world-games/jobdocks";
import activity from "./index";

type Payload = { jobs: { emoji: string; text: string }[] };

/** What each question really asks, read from the strings keys rather than from the generator's answer. */
const REAL: Record<string, string> = {
  reach: "length", gap: "length", oar: "length", bridge: "length", door: "length",
  sink: "weight", lift: "weight", gull: "weight", shelf: "weight", net: "weight",
  juice: "capacity", rain: "capacity", bowls: "capacity", tank: "capacity", milk: "capacity",
};
const attrOf = (token: string): string => {
  const [, kind, a, b] = token.slice(1).split(".");
  return kind === "r" ? REAL[a!]! : b!;
};

describe("preschool-what-to-measure", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-what-to-measure" }).failures).toEqual([]);
  });

  it("answers each job with the attribute it asks about, with more jobs on higher tiers", () => {
    const seen = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { jobs } = q["payload"] as Payload;
        expect(jobs).toHaveLength(tier + 1);
        expect(new Set(jobs.map((j) => j.text)).size).toBe(jobs.length);
        expect(q.correctId).toBe(jobs.map((j) => attrOf(j.text)).join(","));
        if (tier === 2) {
          // One object, three different things to measure: never two cards for the same tool.
          expect(new Set(jobs.map((j) => j.emoji)).size).toBe(1);
          expect(q.correctId!.split(",").sort()).toEqual(["capacity", "length", "weight"]);
        }
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, "length").correct).toBe(false);
        q.correctId!.split(",").forEach((a, i) => seen.add(`${tier}:${i}:${a}`));
      }
    }
    // Every tool is sometimes right at every place in the row, on every tier.
    expect(seen.size).toBe((2 + 3 + 4) * 3);
  });

  it("never lets a job be matched to a button by its picture or its word", () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const tier of [1, 2, 3]) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const { scene } = activity.toPresentation!(q, lang).presentation as unknown as {
            scene: { jobs: Payload["jobs"]; tools: { emoji: string; name: string }[] };
          };
          for (const job of scene.jobs) {
            for (const tool of scene.tools) {
              expect(job.emoji).not.toBe(tool.emoji);
              expect(job.text).not.toMatch(new RegExp(`(^|[^\\p{L}])${tool.name}s?([^\\p{L}]|$)`, "iu"));
            }
          }
        }
      }
    }
  });

  it("has every question in English and French", () => {
    const en = jobStrings("en");
    const fr = jobStrings("fr");
    expect(Object.keys(fr)).toEqual(Object.keys(en));
    for (const key of Object.keys(en)) expect(fr[key]).not.toBe(en[key]);
    for (let seed = 1; seed <= 100; seed++) {
      for (const tier of [1, 2, 3]) {
        for (const lang of ["en", "fr"] as const) {
          const q = activity.generateQuestion(tier, seed);
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§|NaN/);
        }
      }
    }
  });

  it("writes French with the right article for each vessel", () => {
    const v = { id: "x", emoji: "", en: "pot", fr: "la marmite", fem: true, stuffEn: "soup", stuffFr: "de soupe", someFr: "de la soupe" };
    expect(vesselAsks(v).length[0]!.fr).toBe("Quelle est la hauteur de la marmite ?");
    expect(vesselAsks({ ...v, fr: "le seau", fem: false }).length[0]!.fr).toBe("Quelle est la hauteur du seau ?");
  });
});
