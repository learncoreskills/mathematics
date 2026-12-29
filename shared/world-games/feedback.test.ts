import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import abSort from "../../islands/decimals-percent-ratio/activities/add-or-multiply-sort/index.js";
import carry from "../../islands/operations/activities/column-carry-machine/index.js";
import crate from "../../islands/operations/activities/carry-the-crate/index.js";
import crateManifest from "../../islands/operations/activities/carry-the-crate/activity.json";
import bridge from "../../islands/operations/activities/sum-bridge-puzzle/index.js";
import { defineWorldGame } from "./operon.js";
import { hintText, reasonForAnswer } from "./feedback.js";

// F-2026-12-17-0101: an optional hint ladder and wrong-answer reason in the world-game contract.

const EN = { "hint.look": "Look again at the ones column.", "hint.more": "Add the ones, then carry.", "reason.forgot-carry": "You added each column alone. Did a ten move over?", "reason.custom": "A custom reason." };
const FR = { "hint.look": "Regarde encore la colonne des unités.", "hint.more": "Additionne les unités, puis retiens.", "reason.forgot-carry": "Tu as additionné chaque colonne seule. Une dizaine a-t-elle bougé ?", "reason.custom": "Une raison." };

const make = (extra: Record<string, unknown>, strings: { en: Record<string, string>; fr: Record<string, string> } = { en: EN, fr: FR }) =>
  defineWorldGame({ manifest: crateManifest, label: { en: "x", fr: "x" }, land: "G3", spec: { world: "op", family: "column", kind: "add" }, strings, ...extra } as never);

type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: typeof crate, q: ReturnType<typeof crate.generateQuestion>, lang: "en" | "fr" = "en"): Record<string, string> =>
  (activity.toPresentation!(q, lang).presentation as unknown as Scene).scene.ui;

/** A seed whose question carries misconception tags (a column addition tags forgot-carry decoys). */
function taggedSeed(activity: typeof crate): { q: ReturnType<typeof crate.generateQuestion>; tags: Record<string, string>; seed: number } {
  for (let seed = 1; seed < 400; seed++) {
    const q = activity.generateQuestion(1, seed);
    const tags = q["misconception"] as Record<string, string> | undefined;
    if (tags !== undefined && Object.values(tags).includes("forgot-carry")) return { q, tags, seed };
  }
  throw new Error("no tagged question found");
}

describe("a game with neither hook", () => {
  const baseline = JSON.parse(readFileSync(new URL("./feedback.baseline.json", import.meta.url), "utf8")) as Record<string, unknown>;

  it("presents byte-equal to the output recorded before the change", () => {
    for (const [name, activity] of [["column-carry-machine", carry], ["add-or-multiply-sort", abSort]] as const) {
      for (const lang of ["en", "fr"] as const) {
        for (const seed of [1, 7, 42]) {
          const shown = activity.toPresentation!(activity.generateQuestion(1, seed), lang);
          expect(JSON.stringify(shown), `${name} ${lang} ${seed}`).toBe(JSON.stringify(baseline[`${name}/${lang}/${seed}`]));
        }
      }
    }
  });

  it("emits no hint and no reason keys", () => {
    const { q } = taggedSeed(bridge);
    expect(Object.keys(uiOf(bridge, q)).filter((k) => /^(hint|reason)/.test(k))).toEqual([]);
  });

  it("gets no label for the shared help line; a game with a hook gets it in both languages", () => {
    const { q } = taggedSeed(bridge);
    expect(uiOf(bridge, q)["help"]).toBeUndefined();
    const game = make({ hint: () => "hint.look" });
    const hinted = game.generateQuestion(1, 5);
    expect(uiOf(game, hinted, "en")["help"]).toBe("Help");
    expect(uiOf(game, hinted, "fr")["help"]).toBe("Aide");
  });
});

describe("hint ladder", () => {
  const hint = (_q: unknown, attempts: number): string | undefined => (attempts === 1 ? "hint.look" : attempts >= 2 ? "hint.more" : undefined);

  it("presents hint.1..hint.3 as already-translated text, in the requested language", () => {
    const game = make({ hint });
    const q = game.generateQuestion(1, 5);
    expect(uiOf(game, q, "en")).toMatchObject({ "hint.1": EN["hint.look"], "hint.2": EN["hint.more"], "hint.3": EN["hint.more"] });
    expect(uiOf(game, q, "fr")).toMatchObject({ "hint.1": FR["hint.look"], "hint.2": FR["hint.more"] });
  });

  it("gives no hint at attempts 0 or for a hook that has nothing to say", () => {
    expect(hintText((() => "hint.look") as never, {} as never, 0, ((k: string) => k) as never)).toBeUndefined();
    expect(hintText(hint as never, {} as never, 1, ((k: string) => k) as never)).toBe("hint.look");
    expect(hintText(undefined, {} as never, 1, ((k: string) => k) as never)).toBeUndefined();
    const silent = make({ hint: () => undefined });
    expect(Object.keys(uiOf(silent, silent.generateQuestion(1, 5))).some((k) => k.startsWith("hint."))).toBe(false);
  });

  it("is deterministic for a seed", () => {
    const game = make({ hint });
    const q = game.generateQuestion(1, 11);
    expect(JSON.stringify(uiOf(game, q))).toBe(JSON.stringify(uiOf(game, q)));
    expect(JSON.stringify(uiOf(game, game.generateQuestion(1, 11)))).toBe(JSON.stringify(uiOf(game, q)));
  });

  it("lets the hook see the question", () => {
    const seen: unknown[] = [];
    const game = make({ hint: (q: unknown) => (seen.push(q), "hint.look") });
    const q = game.generateQuestion(1, 5);
    uiOf(game, q);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((s) => (s as { correctId?: string }).correctId === q.correctId)).toBe(true);
  });
});

describe("wrong-answer reason", () => {
  it("defaults to the reason.<tag> string for every tag the question carries", () => {
    const game = make({});
    const { q, tags } = taggedSeed(game);
    const ui = uiOf(game, q);
    expect(ui["reason.forgot-carry"]).toBe(EN["reason.forgot-carry"]);
    expect(uiOf(game, q, "fr")["reason.forgot-carry"]).toBe(FR["reason.forgot-carry"]);
    const tagged = Object.keys(tags).find((id) => tags[id] === "forgot-carry")!;
    expect(reasonForAnswer(ui, tagged)).toBe(EN["reason.forgot-carry"]);
  });

  it("skips a tag with no string rather than failing", () => {
    const game = make({}, { en: {}, fr: {} });
    const { q } = taggedSeed(game);
    expect(Object.keys(uiOf(game, q)).filter((k) => /^reason/.test(k))).toEqual([]);
  });

  it("uses wrongReason when given, per answer, and falls back to the default when it returns undefined", () => {
    const { tags, seed } = taggedSeed(make({}));
    const forgot = Object.keys(tags).find((id) => tags[id] === "forgot-carry")!;
    const overridden = make({ wrongReason: (_q: unknown, answer: string) => (answer === forgot ? "reason.custom" : undefined) });
    const ui = uiOf(overridden, overridden.generateQuestion(1, seed));
    expect(reasonForAnswer(ui, forgot)).toBe(EN["reason.custom"]);
    expect(ui["reason.forgot-carry"]).toBe(EN["reason.custom"]);
    const silent = make({ wrongReason: () => undefined });
    expect(reasonForAnswer(uiOf(silent, silent.generateQuestion(1, seed)), forgot)).toBe(EN["reason.forgot-carry"]);
  });

  it("matches a typed answer by number value, like checkOutcome", () => {
    const ui = { reasonFor: JSON.stringify({ "35": "carry", "-2": "neg", "3.5": "dec" }) };
    expect(reasonForAnswer(ui, "35")).toBe("carry");
    expect(reasonForAnswer(ui, "35.0")).toBe("carry");
    expect(reasonForAnswer(ui, "−2")).toBe("neg");
    expect(reasonForAnswer(ui, "3,5")).toBe("dec");
    expect(reasonForAnswer(ui, "36")).toBeUndefined();
    expect(reasonForAnswer({}, "35")).toBeUndefined();
  });
});
