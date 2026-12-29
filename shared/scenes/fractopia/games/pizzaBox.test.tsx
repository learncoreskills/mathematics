import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/pizza-quarters/index.js";
import type { PizzaBoxPayload } from "../../../fractopia-games/pizzaBox.js";

const WORDS = {
  en: { slice: "Slice", out: "Take one out", half: "a half", quarter: "a quarter" },
  fr: { slice: undefined, out: "Enlever une part", half: "une moitié", quarter: "un quart" },
} as const;

describe("Fill the Pizza Box plays inside the scene", { timeout: 60_000 }, () => {
  it("fills the box, lets a slice be taken out, names one and sends the right answer", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        const q = activity.generateQuestion(tier, tier);
        const p = q["payload"] as PizzaBoxPayload;
        const shown = activity.toPresentation!(q, lang);
        if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
        const onAnswer = vi.fn();
        const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
        const loose = container.querySelectorAll<HTMLButtonElement>(".pb-loose");
        const right = loose[p.sizes.indexOf(60 / p.friends)]!;
        if (words.slice !== undefined) expect(right.getAttribute("aria-label")).toContain(words.slice);
        const go = container.querySelector<HTMLButtonElement>(".fg-go")!;
        await user.click(right);
        await user.click(screen.getByRole("button", { name: words.out }));
        for (let i = 0; i < p.friends; i++) await user.click(right);
        expect(right.disabled).toBe(true);
        expect(go.disabled).toBe(true);
        await user.click(screen.getByRole("button", { name: p.friends === 2 ? words.half : words.quarter }));
        await user.click(go);
        expect(onAnswer).toHaveBeenCalledTimes(1);
        expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct).toBe(true);
        expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
        unmount();
      }
    }
  });
});
