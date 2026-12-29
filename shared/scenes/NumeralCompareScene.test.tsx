import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { numeralCompareAnswer } from "./numeralCompareAnswer.js";
import type { NumeralCompareScene as CompareData } from "./types.js";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { numeralCompareFlaw } from "./NumeralCompareScene.js";
import { SceneView } from "@learncoreskills/activity-ui";
import "../registerScenes.js";
import type { SceneOutcome } from "@learncoreskills/activity-ui";

const compare = (extra: Partial<CompareData> = {}, a = 3, b = 7): CompareData => ({
  type: "numeral-compare",
  mode: "pick",
  ask: "bigger",
  cards: [
    { id: "a", text: String(a), value: a },
    { id: "b", text: String(b), value: b, style: 1 },
  ],
  reveal: "dots",
  ...extra,
});

function renderScene(scene: CompareData, outcome: SceneOutcome = "pending") {
  const onAnswer = vi.fn();
  const utils = render(<SceneView scene={scene} label="Which is bigger?" outcome={outcome} reducedMotion onAnswer={onAnswer} />);
  return { ...utils, onAnswer };
}

describe("numeral-compare scene (F7)", () => {
  it("knows the right answer for each mode", () => {
    expect(numeralCompareAnswer(compare())).toBe("b");
    expect(numeralCompareAnswer(compare({ ask: "smaller" }))).toBe("a");
    expect(numeralCompareAnswer(compare({ mode: "judge" }, 7, 3))).toBe("bigger");
    expect(numeralCompareAnswer(compare({ mode: "judge" }, 3, 7))).toBe("smaller");
    expect(numeralCompareAnswer(compare({ mode: "judge" }, 4, 4))).toBe("same");
    expect(numeralCompareAnswer(compare({ mode: "twin" }, 6, 9))).toBe("different");
    expect(numeralCompareAnswer(compare({ mode: "twin" }, 6, 6))).toBe("same");
  });

  it("pick mode: big named cards, tap the bigger one (keyboard too), then dots appear", async () => {
    const user = userEvent.setup();
    const { onAnswer, container, rerender } = renderScene(compare());
    expect(container.querySelector(".nc2-dots")).toBeNull();
    const card = screen.getByRole("button", { name: "Number 7" });
    expect(card.className).toContain("sk-target");
    card.focus();
    await user.keyboard("{Enter}");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("b");
    expect(screen.getByRole("button", { name: "Number 3" })).toBeDisabled();
    rerender(<SceneView scene={compare()} label="q" outcome="correct" reducedMotion onAnswer={vi.fn()} />);
    expect(container.querySelectorAll(".nc2-dot")).toHaveLength(10);
    expect(container.querySelector(".nc2-card--right")).not.toBeNull();
  });

  it("judge mode: Bigger / Smaller / Same picture buttons with names", async () => {
    const user = userEvent.setup();
    const { onAnswer } = renderScene(compare({ mode: "judge", reveal: "ten-frame" }, 4, 4));
    for (const name of ["Bigger", "Smaller", "Same"]) expect(screen.getByRole("button", { name })).toHaveClass("sk-target");
    await user.click(screen.getByRole("button", { name: "Same" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("same");
  });

  it("twin mode: same number or different, on look-alike cards in different styles", async () => {
    const user = userEvent.setup();
    const { onAnswer, container } = renderScene(compare({ mode: "twin" }, 6, 9));
    expect(container.querySelector(".nc2-style-1")).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "Different" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("different");
  });

  it("reveals ten-frames and a number line too", () => {
    const frames = renderScene(compare({ reveal: "ten-frame" }, 3, 12), "wrong");
    expect(frames.container.querySelectorAll(".nc2-frame")).toHaveLength(3);
    frames.unmount();
    const line = renderScene(compare({ reveal: "number-line" }), "correct");
    expect(line.container.querySelectorAll(".nc2-line-marker")).toHaveLength(2);
  });

  it("names the mistake for a close pair, a zero and look-alike twins", () => {
    expect(numeralCompareFlaw(compare({}, 4, 5))).toBe("scene.numeral-compare.close");
    expect(numeralCompareFlaw(compare({}, 0, 1))).toBe("scene.numeral-compare.zero");
    expect(numeralCompareFlaw(compare({}, 2, 9))).toBe("scene.numeral-compare.wrong");
    expect(numeralCompareFlaw(compare({ mode: "twin" }, 6, 9))).toBe("scene.numeral-compare.twinCue");
    const { container } = renderScene(compare({}, 4, 5), "wrong");
    expect(container.querySelector(".nc2-flaw")).toHaveTextContent("These two are close");
  });

  it("has en and fr text for every key", () => {
    const gaps = keyParityGaps(keysWithPrefix("scene.numeral-compare."));
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});
