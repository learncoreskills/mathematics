import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/fair-halves-sort/index.js";

const WORDS = {
  en: { pair: "Pair off two toys", fair: "Fair halves", left: "One left over", each: "Each friend gets", take: "Take back Basket 1" },
  fr: { pair: "Mettre deux jouets dans les files", fair: "Deux moitiés égales", left: "Il en reste un", each: "Chaque ami reçoit", take: "Reprendre Panier 1" },
} as const;

describe("Fair or Left Over? plays inside the scene", { timeout: 120_000 }, () => {
  it("pairs off, sorts, takes one back and checks", async () => {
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
          const parts = (q.correctId ?? "").split("-");
          const sort = async (part: string): Promise<void> => {
            if (part === "x") await user.click(screen.getByRole("button", { name: words.left }));
            else {
              await user.click(screen.getByRole("button", { name: words.fair }));
              await user.click(screen.getByRole("button", { name: `${words.each} ${part}` }));
            }
          };
          if (tier === 1) await user.click(screen.getByRole("button", { name: words.pair }));
          // Put the first basket in, take it out again, then sort all three.
          await sort(parts[0]!);
          await user.click(screen.getByRole("button", { name: words.take }));
          for (const part of parts) await sort(part);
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
