import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/half-the-set/index.js";
import type { MissingPlatePayload } from "../../../fractopia-games/missingPlate.js";

const WORDS = {
  en: { add: "Put a snack on Fox's plate", back: "Take one back" },
  fr: { add: "Mettre un goûter dans l’assiette de Renard", back: "En reprendre un" },
} as const;

describe("The Missing Plate plays inside the scene", { timeout: 60_000 }, () => {
  it("fills the second plate, takes one back and sends what really happened", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const fair of [true, false]) {
          const q = activity.generateQuestion(tier, tier);
          const { total } = q["payload"] as MissingPlatePayload;
          const half = total / 2;
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const add = screen.getByRole<HTMLButtonElement>("button", { name: words.add });
          const go = container.querySelector<HTMLButtonElement>(".fg-go")!;
          expect(go.disabled).toBe(true);
          await user.click(add);
          await user.click(screen.getByRole("button", { name: words.back }));
          const put = fair ? half : half + 1;
          for (let i = 0; i < put; i++) await user.click(add);
          await user.click(go);
          const sent = onAnswer.mock.calls[0]![0] as string;
          expect(sent).toBe(String(put));
          expect(activity.validateAnswer(q, sent).correct).toBe(fair);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
          const done = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="correct" reducedMotion onAnswer={onAnswer} />);
          expect(done.container.textContent).toContain(lang === "en" ? `Half of ${total} is ${half}.` : `La moitié de ${total} est ${half}.`);
          done.unmount();
        }
      }
    }
  });
});
