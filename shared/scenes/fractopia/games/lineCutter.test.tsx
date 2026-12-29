import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/shape-splitter/index.js";
import type { LineCutterPayload } from "../../../fractopia-games/lineCutter.js";

const WORDS = {
  en: { add: "Add a line", remove: "Take a line away", line: "Line" },
  fr: { add: "Ajouter un trait", remove: "Enlever un trait", line: "Trait" },
} as const;

/** Where the lines go for equal shares. */
function solution(p: LineCutterPayload): number[] {
  if (p.food === "pizza") return Array.from({ length: p.shares }, (_, i) => (i * p.heights.length) / p.shares);
  const size = p.heights.reduce((a, b) => a + b, 0) / p.shares;
  const lines: number[] = [];
  let sum = 0;
  p.heights.forEach((h, i) => {
    sum += h;
    if (sum % size === 0 && i + 1 < p.heights.length) lines.push(i + 1);
  });
  return lines;
}

describe("Line Cutter plays inside the scene", { timeout: 120_000 }, () => {
  it("adds a line, takes it away, moves lines with the arrow keys and sends the right answer", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3, 4]) {
          const q = activity.generateQuestion(tier, seed);
          const p = q["payload"] as LineCutterPayload;
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const go = container.querySelector<HTMLButtonElement>(".fg-go")!;
          expect(go.disabled).toBe(true);
          await user.click(screen.getByRole("button", { name: words.add }));
          await user.click(screen.getByRole("button", { name: words.remove }));
          expect(screen.queryAllByRole("slider")).toHaveLength(0);
          // Largest place first, so that each new line (which starts at the first free place) has a clear way.
          const targets = solution(p).sort((a, b) => b - a);
          for (const [i, target] of targets.entries()) {
            await user.click(screen.getByRole("button", { name: words.add }));
            const slider = screen.getByRole("slider", { name: `${words.line} ${i + 1}` });
            slider.focus();
            for (let tries = 0; tries < 12 && slider.getAttribute("aria-valuenow") !== String(target); tries++) await user.keyboard("{ArrowRight}");
            expect(slider.getAttribute("aria-valuenow")).toBe(String(target));
          }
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
