import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { cardsLeft } from "../../../../shared/world-games/gateRules";
import activity from "./index";

interface Thing {
  id: string;
  colour?: string;
  shape?: string;
  size?: string;
  emoji?: string;
  kind?: string;
  label: string;
  passes: boolean;
}
interface Card {
  id: string;
  label: string;
  trait: "colour" | "shape" | "size" | "kind";
  value: string;
}
interface Payload {
  things: Thing[];
  cards: Card[];
  given: string[];
}

const KIND_OF: Record<string, string> = {};
for (const [kind, emoji] of Object.entries({
  fruit: ["🍎", "🍌", "🍇", "🍓", "🍊"],
  animals: ["🐶", "🐱", "🐰", "🐹", "🐟"],
  vehicles: ["🚗", "🚲", "🚌", "🚂", "🛴"],
  sports: ["⚽", "🏀", "🎾", "🏐", "🏈"],
})) {
  for (const e of emoji) KIND_OF[e] = kind;
}

/** Whether a rule card names the thing (the gate's rule would let it through). */
const fits = (card: Card, thing: Thing): boolean => (card.trait === "kind" ? KIND_OF[thing.emoji ?? ""] === card.value : thing[card.trait] === card.value);

function roll(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload, correctId: q.correctId as string, tags: q["misconception"] as Record<string, string> };
}

describe("guess-my-rule", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "guess-my-rule" }).failures).toEqual([]);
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

  it("speaks English and French and rolls new things for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });

  it("the gate lets through exactly the things the right card names", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 80; seed++) {
        const { p, correctId } = roll(tier, seed);
        const truth = p.cards.find((c) => c.id === correctId)!;
        expect(truth, `${tier}/${seed}: the right card is on the table`).toBeDefined();
        for (const t of p.things) expect(t.passes, `${tier}/${seed}: ${t.id}`).toBe(fits(truth, t));
      }
    }
  });

  it("no wrong card fits every test: only the right card agrees with the whole shelf", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 80; seed++) {
        const { p, correctId } = roll(tier, seed);
        const agreeing = p.cards.filter((c) => p.things.every((t) => fits(c, t) === t.passes));
        expect(agreeing.map((c) => c.id), `${tier}/${seed}`).toEqual([correctId]);
        // and each wrong card is broken by a thing that went through (so the child sees it in the lane)
        for (const c of p.cards.filter((x) => x.id !== correctId)) {
          expect(p.things.some((t) => t.passes && !fits(c, t)), `${tier}/${seed}: ${c.id} survives every thing that goes through`).toBe(true);
        }
      }
    }
  });

  it("one test never decides: the things that go through differ in every other look", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 80; seed++) {
        const { p, correctId } = roll(tier, seed);
        const truth = p.cards.find((c) => c.id === correctId)!;
        const passers = p.things.filter((t) => t.passes);
        if (truth.trait === "kind") {
          expect(passers.length).toBe(4);
          continue;
        }
        const looks = (["colour", "shape", ...(tier >= 3 ? ["size"] : [])] as ("colour" | "shape" | "size")[]).filter((t) => t !== truth.trait);
        for (const t of looks) expect(new Set(passers.map((x) => x[t])).size, `${tier}/${seed}: ${t}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("can always be finished: enough things go through, ids and names are unique, the given ones went through", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 80; seed++) {
        const { p } = roll(tier, seed);
        const passers = p.things.filter((t) => t.passes);
        expect(passers.length, `${tier}/${seed}`).toBeGreaterThan(0);
        expect(cardsLeft(p.cards, p.things).length, `${tier}/${seed}: testing everything leaves one card`).toBe(1);
        for (const t of p.things) if (t.emoji !== undefined) expect(t.kind).toBe(KIND_OF[t.emoji]);
        expect(new Set(p.things.map((t) => t.id)).size).toBe(p.things.length);
        expect(new Set(p.things.map((t) => t.label)).size).toBe(p.things.length);
        expect(new Set(p.cards.map((c) => c.label)).size).toBe(p.cards.length);
        for (const id of p.given) expect(p.things.find((t) => t.id === id)?.passes, `${tier}/${seed}: given ${id}`).toBe(true);
        expect(p.given.length).toBe(tier === 1 ? 1 : 0);
        for (const t of p.things) {
          expect(`${t.id}${t.label}`).not.toMatch(/[,=]$/);
          expect(t.id).not.toMatch(/[,=]/);
        }
      }
    }
  });

  it("keeps the cards asleep while two cards still fit what was tested", () => {
    const cards = [
      { trait: "colour" as const, value: "yellow" },
      { trait: "size" as const, value: "small" },
    ];
    const seen = [
      { colour: "yellow", size: "small", passes: true },
      { colour: "blue", size: "big", passes: false },
    ];
    expect(cardsLeft(cards, seen)).toHaveLength(2);
    expect(cardsLeft(cards, [...seen, { colour: "yellow", size: "big", passes: true }])).toEqual([cards[0]]);
  });

  it("tier 1 needs a test: the thing already shown fits two cards", () => {
    for (let seed = 1; seed <= 80; seed++) {
      const { p, correctId } = roll(1, seed);
      const shown = p.things.filter((t) => p.given.includes(t.id));
      const left = cardsLeft(p.cards, shown);
      expect(left.length, `1/${seed}`).toBe(2);
      expect(left.map((c) => c.id)).toContain(correctId);
    }
  });

  it("varies the hidden rule: every colour and shape at tiers 1 and 2, even over a few seeds", () => {
    for (const tier of [1, 2]) {
      const all = new Set(Array.from({ length: 80 }, (_, i) => roll(tier, i + 1).correctId));
      expect([...all].sort()).toEqual(["colour:blue", "colour:green", "colour:red", "colour:yellow", "shape:circle", "shape:square", "shape:triangle"]);
      const few = new Set(Array.from({ length: 8 }, (_, i) => roll(tier, i + 1).correctId));
      expect(few.size, `tier ${tier}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("gets harder: tier 1 has three cards and a head start, later tiers four cards, then size and kinds", () => {
    const kinds = new Set<string>();
    let sawSize = false;
    for (let seed = 1; seed <= 80; seed++) {
      const one = roll(1, seed).p;
      expect(one.cards.length).toBe(3);
      expect(new Set(one.cards.map((c) => c.trait)).size).toBe(2);
      expect(one.things.length).toBe(6);

      const two = roll(2, seed).p;
      expect(two.cards.length).toBe(4);
      expect(new Set(two.cards.map((c) => c.trait)).size).toBeGreaterThanOrEqual(2);
      expect(two.cards.every((c) => c.trait !== "size" && c.trait !== "kind")).toBe(true);
      expect(two.things.length).toBe(8);

      const three = roll(3, seed);
      expect(three.p.cards.length).toBe(4);
      for (const c of three.p.cards) kinds.add(c.trait);
      if (three.p.cards.some((c) => c.trait === "size")) sawSize = true;
    }
    expect(kinds.has("kind")).toBe(true);
    expect(kinds.has("size")).toBe(true);
    expect(sawSize).toBe(true);
  });

  it("every wrong card names its slip, in both languages", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const { p, correctId, tags } = roll(tier, seed);
        const wrong = p.cards.filter((c) => c.id !== correctId);
        expect(Object.keys(tags).sort()).toEqual(wrong.map((c) => c.id).sort());
        const truth = p.cards.find((c) => c.id === correctId)!;
        for (const c of wrong) expect(tags[c.id]).toBe(c.trait === truth.trait ? "sameLook" : "otherLook");
      }
    }
    const strings = activity.strings;
    expect(Object.keys(strings.en).filter((k) => k.startsWith("reason.")).sort()).toEqual(Object.keys(strings.fr).filter((k) => k.startsWith("reason.")).sort());
  });
});
