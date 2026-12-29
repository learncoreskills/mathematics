import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import story from "../../../islands/time/activities/story-strip-order/index.js";
import { CHRYSALIS_DRAWING } from "../../world-games/mixup.js";
import "../../registerScenes.js";

// There is no chrysalis emoji: the frame must show a drawing, never the picture's key as a word.

/** The first tier 3 question that tells the butterfly story. */
function butterfly(lang: "en" | "fr") {
  for (let seed = 1; seed <= 50; seed++) {
    const shown = story.toPresentation!(story.generateQuestion(3, seed), lang);
    if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
    const scene = shown.presentation.scene!;
    if (JSON.stringify(scene).includes(CHRYSALIS_DRAWING)) return scene;
  }
  throw new Error("no butterfly story in 50 seeds");
}

describe("story strip chrysalis picture", () => {
  it.each(["en", "fr"] as const)("draws the chrysalis in its frame (%s)", (lang) => {
    const { container, unmount } = render(<SceneView scene={butterfly(lang)} label="game" outcome="pending" reducedMotion onAnswer={() => {}} />);
    const pictures = [...container.querySelectorAll(".mx-pic")];
    expect(pictures).toHaveLength(5);
    const drawn = pictures.filter((p) => p.querySelector("svg") !== null);
    expect(drawn).toHaveLength(1);
    expect(drawn[0]!.textContent).toBe("");
    expect(container.textContent).not.toContain(CHRYSALIS_DRAWING);
    unmount();
  });
});
