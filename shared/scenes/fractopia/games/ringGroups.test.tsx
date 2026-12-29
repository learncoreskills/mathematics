import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/syllabus-g1-half-and-quarter-of-a-set/index.js";

const WORDS = {
  en: { animal: "Animal", draw: /Draw a ring/, number: "Number", next: "Next: a quarter", back: /Back to half/ },
  fr: { animal: "Animal", draw: /Tracer un rond/, number: "Nombre", next: "Ensuite : le quart", back: /Revenir à la moitié/ },
} as const;

// Twelve full play-throughs, one click at a time: a busy full run of the scene tests can take more than two minutes.
describe("Ring the Groups plays inside the scene", { timeout: 300_000 }, () => {
  it("rings halves, then quarters, goes back once and checks", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2]) {
          const q = activity.generateQuestion(tier, seed);
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const [halfRings = "", half = "", quarterRings = "", quarter = ""] = (q.correctId ?? "").split("-");
          const make = async (rings: string, said: string): Promise<void> => {
            const say = () => user.click(screen.getByRole("button", { name: `${words.number} ${said}` }));
            if (tier === 3) await say();
            let next = 1;
            for (const size of rings.split(".")) {
              for (let i = 0; i < Number(size); i++) await user.click(screen.getByRole("button", { name: `${words.animal} ${next++}` }));
              await user.click(screen.getByRole("button", { name: words.draw }));
            }
            if (tier !== 3) await say();
          };
          await make(halfRings, half);
          await user.click(screen.getByRole("button", { name: words.next }));
          await user.click(screen.getByRole("button", { name: words.back }));
          await user.click(screen.getByRole("button", { name: words.next }));
          await make(quarterRings, quarter);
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
