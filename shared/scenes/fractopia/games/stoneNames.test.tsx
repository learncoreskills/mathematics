import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/g2-count-halves-quarters/index.js";
import { stoneName, type StoneNamesPayload } from "../../../fractopia-games/stoneNames.js";

const WORDS = {
  en: { pick: "Name the stone", back: "Go back one stone", check: "Check my names" },
  fr: { pick: "Nommer la pierre", back: "Reculer d'une pierre", check: "Vérifier mes noms" },
} as const;

describe("Name the Stone plays inside the scene", { timeout: 120_000 }, () => {
  it("names each stone, takes one back and checks all five", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3, 4]) {
          const q = activity.generateQuestion(tier, seed);
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const { choices, half } = q["payload"] as StoneNamesPayload;
          const right = q.correctId!.split("-").map(Number);
          const press = (value: number) => user.click(screen.getByRole("button", { name: `${words.pick} ${stoneName(value, half)}` }));
          // A wrong name first, then taken back.
          await press(choices[0]!.find((v) => v !== right[0])!);
          await user.click(screen.getByRole("button", { name: words.back }));
          for (const value of right) await press(value);
          await user.click(screen.getByRole("button", { name: words.check }));
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(onAnswer.mock.calls[0]![0], `${lang} ${tier}/${seed}`).toBe(q.correctId);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
        }
      }
    }
  });
});
