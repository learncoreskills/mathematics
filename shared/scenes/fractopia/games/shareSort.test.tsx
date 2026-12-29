import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/same-share-different-shape/index.js";

const WORDS = {
  en: { cake: "Cake", back: "Take back", h: "Halves", t: "Thirds", q: "Quarters", n: "Not equal" },
  fr: { cake: "Gâteau", back: "Reprendre", h: "Moitiés", t: "Tiers", q: "Quarts", n: "Pas égales" },
} as const;

describe("Look-Alike Cuts plays inside the scene", { timeout: 120_000 }, () => {
  it("sorts every cake, takes one back, and sends the right answer", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3]) {
          const q = activity.generateQuestion(tier, seed);
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const go = container.querySelector<HTMLButtonElement>(".fg-go")!;
          expect(go.disabled).toBe(true);
          const answer = [...String(shown.correctAnswer)] as ("h" | "t" | "q" | "n")[];
          const sort = async (i: number) => {
            await user.click(screen.getByRole("button", { name: `${words.cake} ${i + 1}` }));
            await user.click(screen.getByRole("button", { name: words[answer[i]!] }));
          };
          for (let i = 0; i < answer.length; i++) await sort(i);
          await user.click(screen.getByRole("button", { name: `${words.back} ${words.cake} 1` }));
          expect(go.disabled).toBe(true);
          await sort(0);
          await user.click(go);
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct, `${lang} ${tier}/${seed}`).toBe(true);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
        }
      }
    }
  });
});
