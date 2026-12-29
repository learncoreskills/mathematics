import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/fold-the-half/index.js";
import { judgeFold, marks, outline, type FoldShape } from "../../../fractopia-games/foldFlat.js";

const WORDS = {
  en: { corner: "Corner", dot: "Dot", part: "Part", open: "Open it", match: "They match!", half: "a half" },
  fr: { corner: "Coin", dot: "Point", part: "Partie", open: "Déplier", match: "Ça se recouvre !", half: "une moitié" },
} as const;

describe("Pastry Fold plays inside the scene", { timeout: 60_000 }, () => {
  it("folds, opens, and sends the right or the wrong answer", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (let seed = 1; seed <= 4; seed++) {
          const q = activity.generateQuestion(tier, seed);
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const { shape, turn, crease } = q["payload"] as { shape: FoldShape; turn: number; crease: [number, number] | null };
          const poly = outline(shape, turn);
          const folds = poly.flatMap((_, from) => marks(poly).flatMap((__, to) => (to === from ? [] : [{ from, to, v: judgeFold(poly, from, to, crease) }])));
          const right = seed % 2 === 0;
          const { from, to } = folds.find((f) => (f.v === "half") === right)!;
          const onAnswer = vi.fn();
          const { unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const button = (name: string) => screen.getByRole("button", { name });
          const lay = async () => {
            await user.click(button(`${words.corner} ${from + 1}`));
            await user.click(button(`${words.dot} ${to + 1}`));
          };
          await lay();
          await user.click(button(words.open));
          await lay();
          await user.click(button(words.match));
          if (right) {
            expect(onAnswer).not.toHaveBeenCalled();
            await user.click(button(`${words.part} 1`));
            expect(screen.getAllByText(words.half).length).toBeGreaterThan(0);
          }
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct).toBe(right);
          unmount();
        }
      }
    }
  });
});
