import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeDeal } from "../../../../shared/world-games/dealout.js";
import { checkOutcome } from "../../../../shared/world-games/defineGame.js";
import { reasonForAnswer } from "../../../../shared/world-games/feedback.js";
import activity from "./index";

type Lang = "en" | "fr";
const SEEDS = 150;
const TIERS = [1, 2, 3];
const MODES = ["count", "plain", "sack"];

interface Rolled {
  plates: number[];
  pile: number;
  mode: string;
  nums: number[];
  p: number;
  n: number;
  each: number;
  ids: string[];
  correctId: string;
  tags: Record<string, string>;
  greedy: boolean;
  promptKey: string;
  q: ReturnType<typeof activity.generateQuestion>;
}

function roll(tier: number, seed: number): Rolled {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { plates: number[]; pile: number; mode: string; nums: number[]; friends: unknown[] };
  const vars = q["vars"] as { n: number; p: number; e: number };
  const promptKey = String(q["promptKey"]);
  return {
    plates: payload.plates,
    pile: payload.pile,
    mode: payload.mode,
    nums: payload.nums,
    p: vars.p,
    n: vars.n,
    each: vars.e,
    ids: q["optionIds"] as string[],
    correctId: q.correctId ?? "",
    tags: (q["misconception"] as Record<string, string> | undefined) ?? {},
    greedy: promptKey.endsWith(".greedy"),
    promptKey,
    q,
  };
}

/** What the child would end with by dealing the pile round and round, never taking anything back. */
function naiveDeal(r: Rolled): number[] {
  const plates = [...r.plates];
  for (let k = 0; k < r.pile; k++) plates[k % r.p] = plates[k % r.p]! + 1;
  return plates;
}

describe("fair-or-not-plates", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fair-or-not-plates" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("the pile and the plates always hold p x each, and each is the one right answer", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        const onPlates = r.plates.reduce((a, b) => a + b, 0);
        expect(r.plates, where).toHaveLength(r.p);
        expect([2, 3], where).toContain(r.p);
        expect(r.n, where).toBe(r.p * r.each);
        expect(onPlates + r.pile, where).toBe(r.n);
        expect(r.correctId, where).toBe(String(r.each));
        expect(r.ids.filter((id) => checkOutcome(r.q, id).correct), where).toEqual([r.correctId]);
        // the whole pile is not the share
        expect(checkOutcome(r.q, String(r.n)).correct, where).toBe(false);
      }
    }
  });

  it("a fresh round starts with empty plates; a greedy round has one plate over its share and all others under", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        if (!r.greedy) {
          expect(r.plates.every((c) => c === 0), where).toBe(true);
          expect(r.pile, where).toBe(r.n);
          continue;
        }
        const over = r.plates.filter((c) => c > r.each);
        expect(over, where).toHaveLength(1);
        expect(over[0]! - r.each, where).toBeGreaterThanOrEqual(1);
        expect(over[0]! - r.each, where).toBeLessThanOrEqual(tier);
        expect(r.plates.filter((c) => c !== over[0]).every((c) => c < r.each), where).toBe(true);
        expect(r.pile, where).toBeGreaterThanOrEqual(1);
        // dealing the pile out without taking the extra back can never be fair
        expect(judgeDeal(naiveDeal(r)), where).not.toBe("fair");
      }
    }
  });

  it("the verdict on the plates: same is fair, a gap of one or of more is the slip", () => {
    expect(judgeDeal([3, 3])).toBe("fair");
    expect(judgeDeal([2, 2, 2])).toBe("fair");
    expect(judgeDeal([4, 3])).toBe("oneMore");
    expect(judgeDeal([3, 3, 4])).toBe("oneMore");
    expect(judgeDeal([6, 0])).toBe("manyMore");
    expect(judgeDeal([2, 4, 3])).toBe("manyMore");
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        // dealing it all fairly ends with each on every plate
        expect(judgeDeal(Array.from({ length: r.p }, () => r.each)), where).toBe("fair");
        // one piece slipped to the wrong plate, or everything dumped on one plate, is an unfair share with its own slip
        const slipped = Array.from({ length: r.p }, () => r.each);
        slipped[0] = r.each + 1;
        slipped[1] = r.each - 1;
        const verdict = judgeDeal(slipped);
        expect(verdict, where).toBe("manyMore");
        expect(checkOutcome(r.q, verdict), where).toEqual({ correct: false, misconception: "manyMore" });
        const dumped = Array.from({ length: r.p }, () => 0);
        dumped[0] = r.n;
        expect(checkOutcome(r.q, judgeDeal(dumped)), where).toEqual({ correct: false, misconception: "manyMore" });
        const nearly = Array.from({ length: r.p }, () => r.each);
        nearly[0] = r.each + 1;
        expect(judgeDeal(nearly), where).toBe("oneMore");
        expect(checkOutcome(r.q, judgeDeal(nearly)), where).toEqual({ correct: false, misconception: "oneMore" });
      }
    }
  });

  it("offers six different answers: four numbers and the two uneven-plate answers, five wrong and each naming its slip", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        expect(r.ids, where).toHaveLength(6);
        expect(new Set(r.ids).size, where).toBe(6);
        expect(r.nums.map(String).sort(), where).toEqual(r.ids.filter((id) => /^\d+$/.test(id)).sort());
        expect(r.nums.every((v) => v >= 1), where).toBe(true);
        const wrong = r.ids.filter((id) => id !== r.correctId);
        for (const id of wrong) {
          expect(r.tags[id], `${where} ${id}`).toBeDefined();
          expect(checkOutcome(r.q, id).correct).toBe(false);
        }
        expect(r.tags[r.correctId]).toBeUndefined();
        expect(r.tags[String(r.n)]).toBe("whole");
        expect(r.tags["oneMore"]).toBe("oneMore");
        expect(r.tags["manyMore"]).toBe("manyMore");
      }
    }
  });

  it("mixes fresh and greedy rounds, 2 and 3 friends, and many different shares in every tier", () => {
    for (const tier of TIERS) {
      let greedy = 0;
      let three = 0;
      const shares = new Set<number>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        if (r.greedy) greedy++;
        if (r.p === 3) three++;
        shares.add(r.each);
      }
      expect(greedy, `tier ${String(tier)} greedy`).toBeGreaterThan(SEEDS * 0.3);
      expect(greedy, `tier ${String(tier)} fresh`).toBeLessThan(SEEDS * 0.7);
      if (tier === 1) expect(three).toBe(0);
      else {
        expect(three, `tier ${String(tier)} three friends`).toBeGreaterThan(SEEDS * 0.3);
        expect(three, `tier ${String(tier)} two friends`).toBeLessThan(SEEDS * 0.7);
      }
      expect(shares.size, `tier ${String(tier)} shares`).toBeGreaterThanOrEqual(4);
    }
  });

  it("tiers climb: numbers on plates, then pieces only, then a sack; more pieces and bigger extras", () => {
    const stats = TIERS.map((tier) => {
      let nMin = 99;
      let nMax = 0;
      let extra = 0;
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        expect(r.mode).toBe(MODES[tier - 1]);
        nMin = Math.min(nMin, r.n);
        nMax = Math.max(nMax, r.n);
        if (r.greedy) extra = Math.max(extra, Math.max(...r.plates) - r.each);
      }
      return { nMin, nMax, extra };
    });
    expect(stats[0]).toEqual({ nMin: 4, nMax: 10, extra: 1 });
    expect(stats[1]!.nMin).toBe(6);
    expect(stats[1]!.nMax).toBe(12);
    expect(stats[1]!.extra).toBe(2);
    expect(stats[2]!.nMin).toBe(9);
    expect(stats[2]!.nMax).toBe(16);
    expect(stats[2]!.extra).toBe(3);
  });

  it("does not let a first, last, constant or middle slot be the answer", () => {
    for (const tier of TIERS) {
      const slots = new Set<number>();
      const ranks = new Set<number>();
      const answers = new Set<string>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        slots.add(r.nums.indexOf(r.each));
        ranks.add([...r.nums].sort((a, b) => a - b).indexOf(r.each));
        answers.add(r.correctId);
      }
      expect(slots.size, `tier ${String(tier)} slots`).toBe(4);
      expect(ranks.size, `tier ${String(tier)} ranks`).toBeGreaterThanOrEqual(3);
      expect(answers.size, `tier ${String(tier)} answers`).toBeGreaterThanOrEqual(4);
    }
  });

  it("the first seeds of a tier do not all roll the same round", () => {
    for (const tier of TIERS) {
      const same = [1, 2, 3, 4, 5, 6].filter((s) => {
        const x = roll(tier, s);
        const y = roll(tier, s + 1);
        return x.each === y.each && x.greedy === y.greedy && x.p === y.p;
      });
      expect(same.length).toBeLessThan(6);
    }
  });

  it("speaks English and French, with the real numbers, a reason for each slip and a hint ladder", () => {
    const shown = new Set<string>();
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 40; seed++) {
        const r = roll(tier, seed);
        for (const lang of ["en", "fr"] as Lang[]) {
          const { presentation } = activity.toPresentation!(r.q, lang);
          const text = JSON.stringify(presentation);
          expect(text).not.toContain("undefined");
          expect(text).not.toMatch(/§|\{[a-z]\}/);
          const prompt = (presentation as unknown as { prompt: string }).prompt;
          expect(prompt).toContain(String(r.n));
          expect(prompt).toContain(String(r.p));
          const ui = (presentation as unknown as { scene: { ui: Record<string, string> } }).scene.ui;
          expect(ui["hint.1"]).toBeTruthy();
          expect(ui["hint.3"]).toBeTruthy();
          for (const id of r.ids.filter((x) => x !== r.correctId)) expect(reasonForAnswer(ui, id), `${lang} ${id}`).toBeTruthy();
          if (lang === "en") shown.add(text);
        }
      }
    }
    expect(shown.size).toBeGreaterThan(10);
  });
});
