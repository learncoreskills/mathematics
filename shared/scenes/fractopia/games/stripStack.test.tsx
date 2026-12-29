import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/fold-and-compare/index.js";

const WORDS = {
  en: { add: "Add a quarter", back: "Take one back", done: "Done!", slide: "Slide it over!", same: "Same length!" },
  fr: { add: "Ajouter un quart", back: "En retirer un", done: "J'ai fini !", slide: "Fais glisser !", same: "Même longueur !" },
} as const;

describe("Strip Stack plays inside the scene", { timeout: 120_000 }, () => {
  it("piles up pieces, takes one back, slides them over and finishes", async () => {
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
          const want = Number.parseInt(q.correctId!, 10);
          const add = screen.getByRole("button", { name: words.add });
          // One too many, then take it back.
          for (let i = 0; i <= want; i++) await user.click(add);
          await user.click(screen.getByRole("button", { name: words.back }));
          await user.click(screen.getByRole("button", { name: tier === 1 ? words.done : words.slide }));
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
