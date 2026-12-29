import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/syllabus-g2-thirds-quarters-fifths/index.js";
import { cutterCode, type CutterPickPayload } from "../../../fractopia-games/cutterPick.js";

const WORDS = {
  en: { cutter: "Cutter", loaf: "Loaf", undo: "Undo" },
  fr: { cutter: "Emporte-pièce", loaf: "Pain", undo: "Annuler" },
} as const;

describe("Pick the Cutter plays inside the scene", { timeout: 120_000 }, () => {
  it("stamps each loaf, undoes, and sends the right answer", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3, 4]) {
          const q = activity.generateQuestion(tier, seed);
          const p = q["payload"] as CutterPickPayload;
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const go = container.querySelector<HTMLButtonElement>(".fg-go")!;
          const used = new Set<number>();
          const picks = q.correctId!.split("+").map((code) => {
            const i = p.cutters.findIndex((c, j) => !used.has(j) && cutterCode(c) === code);
            used.add(i);
            return i;
          });
          const play = async () => {
            for (const [loaf, i] of picks.entries()) {
              await user.click(screen.getByRole("button", { name: new RegExp(`^${words.cutter} ${i + 1}:`) }));
              await user.click(screen.getByRole("button", { name: new RegExp(`^${words.loaf} ${loaf + 1},`) }));
            }
          };
          expect(go.disabled).toBe(true);
          await play();
          await user.click(screen.getByRole("button", { name: words.undo }));
          expect(go.disabled).toBe(true);
          await play();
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
