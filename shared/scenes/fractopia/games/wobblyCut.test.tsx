import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/syllabus-g2-splits-shapes-into-equal-shares/index.js";
import { places, wobblySizes, type WobblyCutPayload } from "../../../fractopia-games/wobblyCut.js";

const WORDS = {
  en: { back: "Put it back", line: "Cut" },
  fr: { back: "Remettre le trait", line: "Trait" },
} as const;

/** The line to move and where it goes. */
function solution(p: WobblyCutPayload): { line: number; to: number } {
  for (let line = 0; line < p.cuts.length; line++) {
    for (const to of places(p.food, p.length)) {
      if (p.cuts.includes(to)) continue;
      const sizes = wobblySizes(p.food, p.length, p.cuts.map((c, i) => (i === line ? to : c)));
      if (sizes.every((s) => s === p.length / p.shares)) return { line, to };
    }
  }
  throw new Error("no single move fixes the cut");
}

describe("Fix the Wobbly Cut plays inside the scene", { timeout: 120_000 }, () => {
  it("moves one line with the arrow keys, puts it back, and sends the right answer", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3, 4]) {
          const q = activity.generateQuestion(tier, seed);
          const p = q["payload"] as WobblyCutPayload;
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const go = container.querySelector<HTMLButtonElement>(".fg-go")!;
          expect(go.disabled).toBe(true);
          const { line, to } = solution(p);
          const slider = screen.getByRole("slider", { name: `${words.line} ${line + 1}` });
          slider.focus();
          const arrow = p.food !== "pizza" && to < p.cuts[line]! ? "{ArrowLeft}" : "{ArrowRight}";
          await user.keyboard(arrow);
          expect(go.disabled).toBe(false);
          await user.click(screen.getByRole("button", { name: words.back }));
          expect(slider.getAttribute("aria-valuenow")).toBe(String(p.cuts[line]));
          slider.focus();
          for (let tries = 0; tries < p.length && slider.getAttribute("aria-valuenow") !== String(to); tries++) await user.keyboard(arrow);
          expect(slider.getAttribute("aria-valuenow")).toBe(String(to));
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
