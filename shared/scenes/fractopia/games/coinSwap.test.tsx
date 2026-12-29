import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/two-quarters-make-a-half/index.js";

const WORDS = {
  en: { h: "Add a half coin", q: "Add a quarter coin", back: "Take one back", pull: "Pull the lever", same: "Same amount!" },
  fr: { h: "Ajouter une demi-pièce", q: "Ajouter un quart de pièce", back: "Retirer la dernière pièce", pull: "Tirer le levier", same: "Même quantité !" },
} as const;

describe("Coin Swap plays inside the scene", { timeout: 120_000 }, () => {
  it("adds coins, takes one back, pulls the lever and shows the same amount", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3, 4, 5, 6]) {
          const q = activity.generateQuestion(tier, seed);
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const match = /^(\d+)h(\d+)q$/.exec(q.correctId!);
          // One coin too many, then take it back.
          for (let i = 0; i < Number(match?.[1]); i++) await user.click(screen.getByRole("button", { name: words.h }));
          for (let i = 0; i < Number(match?.[2]); i++) await user.click(screen.getByRole("button", { name: words.q }));
          await user.click(screen.getByRole("button", { name: words.q }));
          await user.click(screen.getByRole("button", { name: words.back }));
          await user.click(screen.getByRole("button", { name: words.pull }));
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(onAnswer.mock.calls[0]![0], `${lang} ${tier}/${seed}`).toBe(q.correctId);
          expect(container.textContent).toContain(words.same);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
        }
      }
    }
  });
});
