import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import type { BuildPartPayload } from "../../../fractopia-games/buildPart.js";
import activity from "../../../../islands/fractions/activities/quarter-the-cubes/index.js";

const WORDS = {
  en: { cube: "Sugar cube", serve: "Put a cube on plate", pour: "Stack on the tower plate", undo: /Undo/ },
  fr: { cube: "Morceau de sucre", serve: "Mettre un sucre sur l'assiette", pour: "Poser sur la tour l'assiette", undo: /Annuler/ },
} as const;

describe("Build the Part plays inside the scene", { timeout: 120_000 }, () => {
  it("stacks the part, undoes a move and checks", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2]) {
          const q = activity.generateQuestion(tier, seed);
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const { help, total, n, d } = q["payload"] as BuildPartPayload;
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const press = (name: string | RegExp) => user.click(screen.getByRole("button", { name }));
          await press(`${words.cube} 1`);
          await press(words.undo);
          if (help === "plates") {
            for (let i = 0; i < total; i++) await press(`${words.serve} ${(i % d) + 1}`);
            for (let plate = 1; plate <= n; plate++) await press(`${words.pour} ${plate}`);
          } else {
            for (let i = 1; i <= Number(q.correctId); i++) await press(`${words.cube} ${i}`);
          }
          const check = container.querySelector<HTMLButtonElement>("button.fg-go");
          if (check === null) throw new Error("no check button");
          await user.click(check);
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(onAnswer.mock.calls[0]![0], `${lang} ${tier}/${seed}`).toBe(q.correctId);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
        }
      }
    }
  });
});
