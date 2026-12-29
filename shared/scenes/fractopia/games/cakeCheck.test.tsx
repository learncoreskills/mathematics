import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/fair-cut-or-not/index.js";

const WORDS = {
  en: { piece: "Piece", turn: "Turn", fair: /Fair: same size/, notFair: /Not fair/ },
  fr: { piece: "Part", turn: "Tourner", fair: /Juste : même taille/, notFair: /Pas juste/ },
} as const;

describe("Fair Cake Check plays inside the scene", { timeout: 60_000 }, () => {
  it("unlocks the answers once two pieces lie the same way, then sends the right one", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (let seed = 1; seed <= 4; seed++) {
          const q = activity.generateQuestion(tier, seed);
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const button = (name: string | RegExp) => screen.getByRole("button", { name });
          const fair = button(words.fair) as HTMLButtonElement;
          expect(fair.disabled).toBe(true);
          await user.click(button(`${words.piece} 1`));
          await user.click(button(`${words.piece} 2`));
          expect(container.querySelector('[data-top="0"]')).not.toBeNull();
          for (let t = 0; t < 4 && fair.disabled; t++) await user.click(button(`${words.turn} 2`));
          expect(fair.disabled).toBe(false);
          const answer = String(shown.correctAnswer);
          await user.click(answer === "fair" ? fair : button(words.notFair));
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct).toBe(true);
          unmount();
        }
      }
    }
  });
});
