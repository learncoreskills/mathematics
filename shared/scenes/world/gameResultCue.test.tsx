import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import staircase from "../../../islands/patterns-algebra/activities/growing-tile-staircase/index.js";
import "../../registerScenes.js";
import { WORLD_STRINGS_EN, WORLD_STRINGS_FR } from "../../world-games/strings.js";

// F-2026-12-16-3006: the answer result showed only as a mascot animation (switched off under reduced motion),
// so no colour, text, icon or live region told the child right from wrong.

const WORDS = { en: WORLD_STRINGS_EN, fr: WORLD_STRINGS_FR } as const;

function show(lang: "en" | "fr", outcome: "pending" | "correct" | "wrong") {
  const q = staircase.generateQuestion(1, 7);
  const shown = staircase.toPresentation!(q, lang);
  if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
  const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome={outcome} reducedMotion onAnswer={() => {}} />);
  const region = container.querySelector<HTMLElement>(".fg-result");
  const text = region?.textContent ?? null;
  const live = region?.getAttribute("aria-live") ?? null;
  unmount();
  return { text, live };
}

describe("world game result cue (not animation only)", () => {
  for (const lang of ["en", "fr"] as const) {
    it(`${lang}: names the result in a polite live region with an icon`, () => {
      const right = show(lang, "correct");
      const wrong = show(lang, "wrong");
      expect(right.live).toBe("polite");
      expect(wrong.live).toBe("polite");
      expect(right.text).toContain(WORDS[lang]["ui.right"]);
      expect(wrong.text).toContain(WORDS[lang]["ui.wrong"]);
      expect(right.text).toContain("✔");
      expect(wrong.text).toContain("✖");
      expect(right.text).not.toBe(wrong.text);
    });

    it(`${lang}: the live region exists but is empty while the question is open`, () => {
      const pending = show(lang, "pending");
      expect(pending.live).toBe("polite");
      expect(pending.text).toBe("");
    });
  }

  it("ships both result words in English and French", () => {
    for (const key of ["ui.right", "ui.wrong"]) {
      expect(WORDS.en[key as keyof typeof WORLD_STRINGS_EN], key).toBeTruthy();
      expect(WORDS.fr[key as keyof typeof WORLD_STRINGS_FR], key).toBeTruthy();
      expect(WORDS.fr[key as keyof typeof WORLD_STRINGS_FR]).not.toBe(WORDS.en[key as keyof typeof WORLD_STRINGS_EN]);
    }
  });
});
