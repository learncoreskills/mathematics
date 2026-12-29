import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { checkOutcome } from "../../../../shared/world-games/defineGame.js";
import { reasonForAnswer } from "../../../../shared/world-games/feedback.js";
import { cardIsFair, cardShape, friendShares, polyArea, stampId, type SplitCard, type SplitType } from "../../../../shared/world-games/fairstamp.js";
import activity from "./index";

type Lang = "en" | "fr";
const SEEDS = 150;
const TIERS = [1, 2, 3];
const TYPES: Record<number, SplitType[]> = {
  1: ["plates", "bar", "sector"],
  2: ["plates", "slices", "bar"],
  3: ["plates", "slices", "slant", "sector"],
};

interface Rolled {
  cards: SplitCard[];
  numbers: boolean;
  scatter: boolean;
  ids: string[];
  correctId: string;
  tags: Record<string, string>;
  truth: boolean[];
  q: ReturnType<typeof activity.generateQuestion>;
}

function roll(tier: number, seed: number): Rolled {
  const q = activity.generateQuestion(tier, seed);
  const payload = q["payload"] as { cards: SplitCard[]; numbers: boolean; scatter: boolean };
  return {
    cards: payload.cards,
    numbers: payload.numbers,
    scatter: payload.scatter,
    ids: q["optionIds"] as string[],
    correctId: q.correctId ?? "",
    tags: (q["misconception"] as Record<string, string> | undefined) ?? {},
    truth: payload.cards.map(cardIsFair),
    q,
  };
}

/** The fairness of a card worked out another way: from what each friend gets, written out by type. */
function fairByHand(card: SplitCard): boolean {
  if (card.type === "plates") return card.counts.every((c) => c === card.counts[0]);
  if (card.type === "slices") {
    const per = card.friends.map((_, who) => card.parts.filter((p) => p.who === who).length);
    return per.every((c) => c === per[0]);
  }
  if (card.type === "sector") {
    const per = card.friends.map((_, who) => card.parts.filter((p) => p.who === who).reduce((a, p) => a + (p.arc[1] ?? 0) - (p.arc[0] ?? 0), 0));
    return per.every((c) => c === per[0]);
  }
  const [left, right] = card.parts.map((p) => polyArea(p.pts)) as [number, number];
  if (card.type === "slant") return Math.abs(left - right) < 1e-6;
  const areas = card.parts.map((p) => polyArea(p.pts));
  return areas.every((a) => Math.abs(a - areas[0]!) < 1e-6);
}

describe("preschool-fair-shares", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-fair-shares" }).failures).toEqual([]);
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

  it("the right answer stamps every share as it really is: each friend gets the same, or not", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        expect(r.cards, where).toHaveLength(tier === 1 ? 3 : 4);
        expect(r.correctId, where).toBe(stampId(r.cards, r.truth));
        r.cards.forEach((c, i) => expect(fairByHand(c), `${where} card ${String(i)} ${c.type}`).toBe(r.truth[i]));
        for (const c of r.cards) {
          expect([2, 3], where).toContain(c.friends.length);
          expect(new Set(c.friends.map((f) => f.icon)).size, where).toBe(c.friends.length);
          // every friend gets something
          expect(friendShares(c).every((s) => s > 0), where).toBe(true);
          if (c.type === "plates") {
            expect(c.counts, where).toHaveLength(c.friends.length);
            expect(c.counts.every((n) => Number.isInteger(n) && n >= 1), where).toBe(true);
            expect(c.icon, where).not.toBe("");
          } else {
            expect(c.counts, where).toEqual([]);
          }
        }
      }
    }
  });

  it("the cakes are whole: the pieces add up to the cake and every friend has a piece", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        for (const c of r.cards) {
          if (c.type === "plates") continue;
          expect(c.parts.length, where).toBeGreaterThanOrEqual(2);
          for (let who = 0; who < c.friends.length; who++) expect(c.parts.some((p) => p.who === who), where).toBe(true);
          if (c.type === "bar") expect(c.parts.reduce((a, p) => a + polyArea(p.pts), 0), where).toBeCloseTo(120 * 60, 6);
          if (c.type === "slant") expect(c.parts.reduce((a, p) => a + polyArea(p.pts), 0), where).toBeCloseTo(120 * 120, 6);
          if (c.type === "slices" || c.type === "sector") {
            const arcs = c.parts.map((p) => ({ s: p.arc[0] ?? 0, e: p.arc[1] ?? 0 }));
            expect(c.parts.every((p) => p.arc.length === 2), where).toBe(true);
            expect(arcs.reduce((a, x) => a + x.e - x.s, 0), where).toBeCloseTo(360, 6);
            arcs.slice(1).forEach((x, i) => expect(x.s, where).toBeCloseTo(arcs[i]!.e, 6));
            if (c.type === "slices") expect(new Set(arcs.map((x) => (x.e - x.s).toFixed(6))).size, where).toBe(1);
          }
        }
      }
    }
  });

  it("offers every combination of stamps once; only the true one is right and each wrong one names its slip", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        const n = r.cards.length;
        expect(r.ids, where).toHaveLength(1 << n);
        expect(new Set(r.ids).size, where).toBe(1 << n);
        expect(r.ids.filter((id) => checkOutcome(r.q, id).correct), where).toEqual([r.correctId]);
        const labels = (r.q["opts"] as { label: string }[]).map((o) => o.label);
        expect(new Set(labels).size, where).toBe(1 << n);
        for (const id of r.ids.filter((x) => x !== r.correctId)) {
          expect(r.tags[id], `${where} ${id}`).toBeDefined();
          // read the word after "=": "a=unfair" also ends with "fair"
          const slips = id.split(",").filter((pair, i) => (pair.split("=")[1] === "fair") !== r.truth[i]).length;
          expect(slips, where).toBeGreaterThanOrEqual(1);
          expect(r.tags[id] === "several", `${where} ${id}`).toBe(slips > 1);
        }
        expect(r.tags[r.correctId]).toBeUndefined();
      }
    }
  });

  it("a single wrong stamp is named by the share it was on and whether a fair share was doubted or an unfair one missed", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        r.cards.forEach((c, i) => {
          const said = r.truth.map((t, k) => (k === i ? !t : t));
          const tag = r.tags[stampId(r.cards, said)];
          const group = c.type === "plates" ? "plates" : c.type === "slices" ? "slices" : c.type === "slant" ? "slant" : "pieces";
          expect(tag, `${String(tier)}/${String(seed)}`).toBe(`${group}${r.truth[i] ? "Doubt" : "Miss"}`);
        });
      }
    }
  });

  it("each place is fair about half the time, so the stamps cannot be guessed from position", () => {
    for (const tier of TIERS) {
      const rounds = Array.from({ length: SEEDS }, (_, i) => roll(tier, i + 1));
      for (let place = 0; place < rounds[0]!.cards.length; place++) {
        const share = rounds.filter((r) => r.truth[place]).length / SEEDS;
        expect(share, `tier ${String(tier)} place ${String(place)}`).toBeGreaterThan(0.35);
        expect(share, `tier ${String(tier)} place ${String(place)}`).toBeLessThan(0.65);
        // already in the first rounds a child meets, each place takes both stamps
        expect(new Set(rounds.slice(0, 20).map((r) => r.truth[place])).size, `tier ${String(tier)} place ${String(place)}`).toBe(2);
        expect(new Set(rounds.slice(0, 20).map((r) => r.cards[place]!.type)).size, `tier ${String(tier)} place ${String(place)} kinds`).toBeGreaterThan(1);
      }
      expect(new Set(rounds.slice(0, 20).map((r) => r.truth.join())).size, `tier ${String(tier)} keys`).toBeGreaterThanOrEqual(4);
    }
  });

  it("fruit is one share in each round, the rest are cakes, and no cake has more than 6 pieces", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        expect(r.cards.filter((c) => c.type === "plates"), where).toHaveLength(1);
        expect(r.cards.every((c) => c.parts.length <= 6), where).toBe(true);
        if (tier === 3) for (const type of ["slant", "sector"]) expect(r.cards.some((c) => c.type === type), `${where} ${type}`).toBe(true);
      }
    }
  });

  it("never shows the same picture twice in a round, even mirrored or with other animals", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 600; seed++) {
        const r = roll(tier, seed);
        expect(new Set(r.cards.map(cardShape)).size, `${String(tier)}/${String(seed)}`).toBe(r.cards.length);
      }
    }
    const [first] = roll(2, 1).cards.filter((c) => c.type === "bar");
    const mirrored = { ...first!, friends: [...first!.friends].reverse(), parts: first!.parts.map((p) => ({ ...p, pts: p.pts.map((v, i) => (i % 2 === 0 ? 120 - v : v)) })) };
    expect(cardShape(mirrored)).toBe(cardShape(first!));
  });

  it("every tier uses its own shares, fair and unfair, and every round has fruit and cake", () => {
    for (const tier of TIERS) {
      const seen = new Map<string, { fair: number; unfair: number }>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        expect(r.cards.some((c) => c.type === "plates"), `${String(tier)}/${String(seed)} fruit`).toBe(true);
        expect(r.cards.some((c) => c.type !== "plates"), `${String(tier)}/${String(seed)} cake`).toBe(true);
        r.cards.forEach((c, i) => {
          expect(TYPES[tier], `tier ${String(tier)} ${c.type}`).toContain(c.type);
          const s = seen.get(c.type) ?? { fair: 0, unfair: 0 };
          if (r.truth[i]) s.fair++;
          else s.unfair++;
          seen.set(c.type, s);
        });
      }
      for (const type of TYPES[tier]!) {
        const s = seen.get(type);
        expect(s?.fair ?? 0, `tier ${String(tier)} ${type} fair`).toBeGreaterThan(SEEDS * 0.1);
        expect(s?.unfair ?? 0, `tier ${String(tier)} ${type} unfair`).toBeGreaterThan(SEEDS * 0.1);
      }
    }
  });

  it("cheats fail: all fair, all unfair, a fixed pattern, the first card, or counting the pieces", () => {
    for (const tier of TIERS) {
      const fairCounts = new Set<number>();
      const firstFair = new Set<boolean>();
      const answers = new Set<string>();
      const wherePositions = new Set<number>();
      let divisibleUnfair = 0;
      let unfairPlates = 0;
      let mostFair = 0;
      let fewestUnfair = 99;
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        const where = `${String(tier)}/${String(seed)}`;
        const fairs = r.truth.filter(Boolean).length;
        fairCounts.add(fairs);
        expect(fairs, where).toBeGreaterThanOrEqual(1);
        expect(fairs, where).toBeLessThan(r.cards.length);
        expect(checkOutcome(r.q, stampId(r.cards, r.cards.map(() => true))).correct, `${where} all fair`).toBe(false);
        expect(checkOutcome(r.q, stampId(r.cards, r.cards.map(() => false))).correct, `${where} all unfair`).toBe(false);
        firstFair.add(r.truth[0]!);
        answers.add(r.truth.map(Number).join(""));
        r.truth.forEach((t, i) => t && wherePositions.add(i));
        r.cards.forEach((c, i) => {
          if (c.type !== "plates" || r.truth[i]) return;
          unfairPlates++;
          if (c.counts.reduce((a, b) => a + b, 0) % c.friends.length === 0) divisibleUnfair++;
        });
        // how much fruit there is does not tell: a fair share can hold more than an unfair one
        r.cards.forEach((c, i) => {
          if (c.type !== "plates") return;
          const total = c.counts.reduce((a, b) => a + b, 0);
          if (r.truth[i]) mostFair = Math.max(mostFair, total);
          else fewestUnfair = Math.min(fewestUnfair, total);
        });
      }
      expect(fairCounts.size, `tier ${String(tier)} fair counts`).toBeGreaterThanOrEqual(2);
      expect(firstFair.size, `tier ${String(tier)} first card`).toBe(2);
      expect(answers.size, `tier ${String(tier)} stamp patterns`).toBeGreaterThanOrEqual(tier === 1 ? 5 : 10);
      expect(wherePositions.size, `tier ${String(tier)} fair positions`).toBe(tier === 1 ? 3 : 4);
      // an unfair plate share often has a total that splits evenly, so the total alone does not give it away
      expect(divisibleUnfair, `tier ${String(tier)} unfair totals`).toBeGreaterThan(unfairPlates * 0.2);
      expect(mostFair, `tier ${String(tier)} total size`).toBeGreaterThan(fewestUnfair);
    }
  });

  it("tiers climb: numbers on plates then none then scattered fruit; 2 friends only, then 2 or 3; more cake kinds", () => {
    const stat = TIERS.map((tier) => {
      let three = 0;
      let top = 0;
      let short = 0;
      for (let seed = 1; seed <= SEEDS; seed++) {
        const r = roll(tier, seed);
        expect(r.numbers, `tier ${String(tier)}`).toBe(tier === 1);
        expect(r.scatter, `tier ${String(tier)}`).toBe(tier === 3);
        r.cards.forEach((c, i) => {
          if (c.friends.length === 3) three++;
          if (c.type === "plates") {
            // the biggest fair share a friend can get on a plate grows with the tier
            if (r.truth[i]) top = Math.max(top, ...c.counts);
            if (!r.truth[i] && Math.max(...c.counts) - Math.min(...c.counts) === 1) short++;
          }
        });
      }
      return { three, top, short };
    });
    expect(stat[0]!.three).toBe(0);
    expect(stat[0]!.top).toBeLessThanOrEqual(5);
    expect(stat[0]!.short).toBe(0);
    expect(stat[1]!.three).toBeGreaterThan(0);
    expect(stat[1]!.short).toBeGreaterThan(0);
    expect(stat[2]!.three).toBeGreaterThan(0);
    expect(stat[2]!.short).toBeGreaterThan(0);
    expect(stat[2]!.top).toBeGreaterThan(stat[0]!.top);
  });

  it("the first seeds of a tier do not all roll the same round", () => {
    for (const tier of TIERS) {
      const same = [1, 2, 3, 4, 5, 6].filter((s) => roll(tier, s).correctId === roll(tier, s + 1).correctId && roll(tier, s).cards[0]!.type === roll(tier, s + 1).cards[0]!.type);
      expect(same.length).toBeLessThan(6);
    }
  });

  it("speaks English and French with a hint ladder, a reason for every wrong answer and distinct option labels", () => {
    const shown = new Set<string>();
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 30; seed++) {
        const r = roll(tier, seed);
        for (const lang of ["en", "fr"] as Lang[]) {
          const { presentation } = activity.toPresentation!(r.q, lang);
          const text = JSON.stringify(presentation);
          expect(text).not.toContain("undefined");
          expect(text).not.toMatch(/§|\{[a-z]\}|NaN/);
          const ui = (presentation as unknown as { scene: { ui: Record<string, string> } }).scene.ui;
          expect(ui["hint.1"]).toBeTruthy();
          expect(ui["hint.3"]).toBeTruthy();
          for (const id of r.ids.filter((x) => x !== r.correctId)) expect(reasonForAnswer(ui, id), `${lang} ${id}`).toBeTruthy();
          if (lang === "en") shown.add(text);
        }
      }
    }
    expect(shown.size).toBeGreaterThan(30);
  });
});
