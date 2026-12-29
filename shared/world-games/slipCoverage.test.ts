import { readFileSync, writeFileSync } from "node:fs";
import type { Activity } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { validActivities } from "../../src/discover.js";

// F-2026-12-18-0606 (T3 package P-2026-12-18-04, task 6): a ratchet on how many wrong options name their slip.
// For every activity that opted in to named-slip feedback (same rule as slipContract.test.ts: its own strings carry a
// `reason.*` or `hint.*` key), count over every tier and 40 seeds the wrong options and how many of them carry a slip tag.
// The share of tagged wrong options may only rise: slipCoverage.baseline.json records it, modelled on feedback.baseline.json.
// Everything is seeded, so the numbers are the same on every run.
// To record a higher share (or a newly opted-in activity) run:  UPDATE_SLIP_BASELINE=1 npx vitest run shared/world-games/slipCoverage.test.ts

const SEEDS = 40;
const LANGS = ["en", "fr"] as const;
const BASELINE_URL = new URL("./slipCoverage.baseline.json", import.meta.url);

type Counts = { wrong: number; tagged: number };
type Baseline = Record<string, Counts>;

const optedIn = (activity: Activity): boolean =>
  LANGS.some((lang) => Object.keys(activity.strings[lang]).some((key) => key.startsWith("reason.") || key.startsWith("hint.")));

const OPTED_IN = validActivities()
  .map((d) => d.activity!)
  .filter(optedIn)
  .sort((a, b) => a.manifest.id.localeCompare(b.manifest.id));

/** Wrong options offered, and how many of them carry a slip tag, over every tier and seed of one activity. */
function measure(activity: Activity): Counts {
  let wrong = 0;
  let tagged = 0;
  for (const tier of activity.manifest.tiers) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = activity.generateQuestion(tier, seed);
      const ids = new Set((q["optionIds"] as string[] | undefined) ?? []);
      ids.delete(q.correctId ?? "");
      const tags = (q["misconception"] as Record<string, string> | undefined) ?? {};
      wrong += ids.size;
      tagged += [...ids].filter((id) => tags[id] !== undefined).length;
    }
  }
  return { wrong, tagged };
}

const MEASURED: Baseline = Object.fromEntries(OPTED_IN.map((a) => [a.manifest.id, measure(a)]));

if (process.env["UPDATE_SLIP_BASELINE"] === "1") {
  const lines = Object.entries(MEASURED).map(([id, c]) => `  ${JSON.stringify(id)}: ${JSON.stringify(c)}`);
  writeFileSync(BASELINE_URL, `{\n${lines.join(",\n")}\n}\n`);
}

const readBaseline = (): Baseline => JSON.parse(readFileSync(BASELINE_URL, "utf8")) as Baseline;

describe("slip coverage ratchet", () => {
  it("finds the opted-in activities from their strings, and each rolls wrong options", () => {
    expect(OPTED_IN.length, "opted-in activities discovered").toBeGreaterThanOrEqual(10);
    for (const [id, c] of Object.entries(MEASURED)) expect(c.wrong, `${id} offers wrong options`).toBeGreaterThan(0);
  });

  it("is deterministic: measuring twice gives the same counts", () => {
    for (const activity of OPTED_IN.slice(0, 5)) expect(measure(activity), activity.manifest.id).toEqual(MEASURED[activity.manifest.id]);
  });

  it("records every opted-in activity, and no activity that is gone", () => {
    expect(Object.keys(readBaseline()).sort()).toEqual(Object.keys(MEASURED).sort());
  });

  for (const activity of OPTED_IN) {
    const id = activity.manifest.id;
    it(`${id}: the share of wrong options that name a slip does not fall`, () => {
      const base = readBaseline()[id];
      expect(base, `${id} is missing from slipCoverage.baseline.json (set UPDATE_SLIP_BASELINE=1 to record it)`).toBeDefined();
      const now = MEASURED[id]!;
      // compare tagged/wrong >= base.tagged/base.wrong with whole numbers, so there is no rounding
      expect(
        now.tagged * base!.wrong >= base!.tagged * now.wrong,
        `${id}: ${String(now.tagged)}/${String(now.wrong)} wrong options name a slip, was ${String(base!.tagged)}/${String(base!.wrong)}. A slip tag was lost.`,
      ).toBe(true);
    });
  }
});
