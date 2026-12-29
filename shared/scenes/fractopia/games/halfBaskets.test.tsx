import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/half-or-not/index.js";

const WORDS = {
  en: { half: "A half", not: "Not a half", back: "Take back Biscuit 1", go: "Go!" },
  fr: { half: "Une moitié", not: "Pas une moitié", back: "Reprendre Biscuit 1", go: undefined },
} as const;

describe("Half Baskets plays inside the scene", { timeout: 60_000 }, () => {
  it("tosses every biscuit, lets one be taken back, then sends the right answer", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        const q = activity.generateQuestion(tier, tier);
        const shown = activity.toPresentation!(q, lang);
        if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
        const onAnswer = vi.fn();
        const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
        const button = (name: string) => screen.getByRole("button", { name });
        const go = container.querySelector<HTMLButtonElement>(".fg-go")!;
        if (words.go !== undefined) expect(go.textContent).toBe(words.go);
        const answer = String(shown.correctAnswer);
        const basket = (c: string) => button(c === "y" ? words.half : words.not);
        await user.click(basket(answer[0] === "y" ? "n" : "y"));
        await user.click(button(words.back));
        expect(go.disabled).toBe(true);
        for (const c of answer) await user.click(basket(c));
        await user.click(go);
        expect(onAnswer).toHaveBeenCalledTimes(1);
        expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct).toBe(true);
        expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
        unmount();
      }
    }
  });
});
