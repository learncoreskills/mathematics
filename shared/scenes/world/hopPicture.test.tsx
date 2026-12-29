import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import estimates from "../../../islands/number-sense/activities/syllabus-g1-estimates-up-to-50/index.js";
import "../../registerScenes.js";

// The hopper can carry a picture above its number line (a jar of buttons to estimate).

function show(tier: number) {
  const q = estimates.generateQuestion(tier, 7);
  const shown = estimates.toPresentation!(q, "en");
  if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
  return render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={() => {}} />);
}

describe("hop game picture", () => {
  it("shows the jar's base-ten blocks above the line, and still lists every tick", () => {
    const { container, unmount } = show(1);
    expect(container.querySelector(".wb")).not.toBeNull();
    expect(container.querySelectorAll(".hp-pad")).toHaveLength(6);
    unmount();
  });

  it("shows the scattered buttons in tier 2", () => {
    const { container, unmount } = show(2);
    const jar = container.querySelector(".wp")!;
    expect(jar.getAttribute("aria-label")).toMatch(/^\d+ 🔘$/);
    unmount();
  });
});
