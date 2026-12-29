import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/half-of-my-toys/index.js";
import type { ToyDealPayload } from "../../../fractopia-games/toyDeal.js";

const WORDS = {
  en: { star: "Put a toy in the star box", heart: "Put a toy in the heart box", back: "Take one back" },
  fr: { star: "Mettre un jouet dans la boîte étoile", heart: "Mettre un jouet dans la boîte cœur", back: "Reprendre un jouet" },
} as const;

describe("Toy Box Deal plays inside the scene", { timeout: 60_000 }, () => {
  it("deals the toys, takes one back, says the half and sends what really happened", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const fair of [true, false]) {
          const q = activity.generateQuestion(tier, tier);
          const { total } = q["payload"] as ToyDealPayload;
          const half = total / 2;
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const star = screen.getByRole<HTMLButtonElement>("button", { name: words.star });
          const heart = screen.getByRole<HTMLButtonElement>("button", { name: words.heart });
          const go = container.querySelector<HTMLButtonElement>(".fg-go")!;
          const say = screen.getByRole<HTMLButtonElement>("button", { name: String(half) });
          await user.click(star);
          await user.click(screen.getByRole("button", { name: words.back }));
          expect(say.disabled).toBe(true);
          for (let i = 0; i < total; i++) await user.click(!fair || i % 2 === 0 ? star : heart);
          expect(star.disabled).toBe(true);
          expect(go.disabled).toBe(true);
          await user.click(say);
          await user.click(go);
          const sent = onAnswer.mock.calls[0]![0] as string;
          expect(sent).toBe(fair ? `${half}+${half}=${half}` : `${total}+0=${half}`);
          expect(activity.validateAnswer(q, sent).correct).toBe(fair);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
        }
      }
    }
  });
});
