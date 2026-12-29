import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView, type SceneOutcome } from "@learncoreskills/activity-ui";
import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";

import "../../registerScenes.js";
import { compareAnswer, matchAnswer, sameFraction, sliceBoundaries } from "./fractionAnswers.js";
import { tickLabel } from "./FractionRulerScene.js";
import type { FractionRulerScene, FractionSliceScene, FractionWallScene } from "./types.js";

function view(scene: FractionSliceScene | FractionWallScene | FractionRulerScene, outcome: SceneOutcome = "pending") {
  const onAnswer = vi.fn();
  render(<SceneView scene={scene} label="Fractopia" outcome={outcome} reducedMotion onAnswer={onAnswer} />);
  return onAnswer;
}

describe("fraction answer rules", () => {
  it("compares two fractions", () => {
    const scene = { compare: [{ n: 3, d: 8 }, { n: 1, d: 2 }] as [{ n: number; d: number }, { n: number; d: number }] };
    expect(compareAnswer({ ...scene, ask: "bigger" })).toBe("b");
    expect(compareAnswer({ ...scene, ask: "smaller" })).toBe("a");
  });

  it("finds how many bricks of a row equal a fraction", () => {
    expect(matchAnswer({ source: { n: 1, d: 2 }, answerRow: 6 })).toBe(3);
    expect(matchAnswer({ source: { n: 1, d: 3 }, answerRow: 4 })).toBeUndefined();
  });

  it("knows equal fractions and slice boundaries", () => {
    expect(sameFraction({ n: 2, d: 4 }, { n: 3, d: 6 })).toBe(true);
    expect(sameFraction({ n: 1, d: 3 }, { n: 1, d: 4 })).toBe(false);
    expect(sliceBoundaries(4)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(sliceBoundaries(2, [0.3])).toEqual([0, 0.3, 1]);
  });

  it("labels ruler ticks as wholes, fractions and mixed numbers", () => {
    expect([0, 1, 4, 5, 9].map((i) => tickLabel(i, 4))).toEqual(["0", "1/4", "1", "1 1/4", "2 1/4"]);
  });
});

describe("fraction-slice scene", () => {
  it("shade: tap slices, press Done, submits how many are coloured", async () => {
    const onAnswer = view({ type: "fraction-slice", shape: "pizza", mode: "shade", parts: 4 });
    const done = screen.getByRole("button", { name: "Done" });
    expect(done).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Slice 1" }));
    await userEvent.click(screen.getByRole("button", { name: "Slice 3" }));
    await userEvent.click(screen.getByRole("button", { name: "Slice 4" }));
    await userEvent.click(done);
    expect(onAnswer).toHaveBeenCalledWith("3");
  });

  it("shade on a bar works the same and a second tap un-colours a slice", async () => {
    const onAnswer = view({ type: "fraction-slice", shape: "bar", mode: "shade", parts: 3 });
    const first = screen.getByRole("button", { name: "Slice 1" });
    await userEvent.click(first);
    await userEvent.click(first);
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Slice 2" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledWith("1");
  });

  it("cut: step the number of equal cuts and submit the parts", async () => {
    const onAnswer = view({ type: "fraction-slice", shape: "pizza", mode: "cut", parts: 1 });
    const more = screen.getByRole("button", { name: "More slices" });
    await userEvent.click(more);
    await userEvent.click(more);
    await userEvent.click(more);
    expect(screen.getByText("4", { selector: "output" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledWith("4");
  });

  it("show: a picture with no controls", () => {
    view({ type: "fraction-slice", shape: "pizza", mode: "show", parts: 8, shaded: [0, 1, 2] });
    expect(screen.getByRole("img", { name: "3/8" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("draws unequal cuts and several wholes", () => {
    const { container } = render(<SceneView scene={{ type: "fraction-slice", shape: "bar", mode: "show", parts: 3, cuts: [0.2, 0.7], wholes: 2, shaded: [0, 1, 3] } as FractionSliceScene} label="w" outcome="pending" reducedMotion />);
    expect(container.querySelectorAll(".frac-bar")).toHaveLength(2);
    expect(container.querySelectorAll(".frac-bar .sl--on")).toHaveLength(3);
  });
});

describe("fraction-wall scene", () => {
  it("match: fill the answer row up to the source fraction", async () => {
    const onAnswer = view({ type: "fraction-wall", mode: "match", rows: [2, 4], source: { n: 1, d: 2 }, answerRow: 4 });
    await userEvent.click(screen.getByRole("button", { name: "2/4" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledWith("2");
  });

  it("compare: tapping a bar submits a or b", async () => {
    const onAnswer = view({ type: "fraction-wall", mode: "compare", rows: [], ask: "bigger", compare: [{ n: 3, d: 8 }, { n: 5, d: 8 }] });
    await userEvent.click(screen.getByRole("button", { name: "5/8" }));
    expect(onAnswer).toHaveBeenCalledWith("b");
  });

  it("show: draws a brick per part with two tones and no buttons", () => {
    const { container } = render(
      <SceneView scene={{ type: "fraction-wall", mode: "show", rows: [4], groupA: ["4:0"], groupB: ["4:1", "4:2"] } as FractionWallScene} label="w" outcome="pending" reducedMotion />,
    );
    expect(container.querySelectorAll(".frac-brick.a")).toHaveLength(1);
    expect(container.querySelectorAll(".frac-brick.b")).toHaveLength(2);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("fraction-ruler scene", () => {
  it("place: tap a tick then Done submits its index", async () => {
    const onAnswer = view({ type: "fraction-ruler", mode: "place", max: 1, den: 4, labels: "wholes" });
    await userEvent.click(screen.getByRole("button", { name: "3/4" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledWith("3");
  });

  it("show: parks the character on the marker with no controls", () => {
    view({ type: "fraction-ruler", mode: "show", max: 2, den: 2, marker: 3, labels: "all" });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("1 1/2")).toBeInTheDocument();
  });
});

describe("fraction scene strings", () => {
  it("exist in English and French", () => {
    const gaps = keyParityGaps(keysWithPrefix("scene.fraction."));
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});
