import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/fold-halves-quarters/index.js";
import type { QuarterPayload } from "../../../fractopia-games/quarterFold.js";

const WORDS = {
  en: { back: "Move the line back", on: "Move the line forward", turn: "Turn the line", fold: "Fold", open: "Open it", redo: "Start again", ready: "It is ready!", quarter: "a quarter", half: "a half", part: "Part" },
  fr: { back: "Reculer le trait", on: "Avancer le trait", turn: "Tourner le trait", fold: "Plier", open: "Ouvrir", redo: "Recommencer", ready: "C'est prêt !", quarter: "un quart", half: "une moitié", part: "Part" },
} as const;

/** The two ways of laying the middle folds that make each order. */
const ANGLES = { blocks: [0, 90], strips: [0, 0], triangles: [45, 135], none: [0, 90] } as const;

describe("Fold Twice, Find Four plays inside the scene", { timeout: 60_000 }, () => {
  it("places both folds, opens, names a part and sends the answer", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (let seed = 1; seed <= 4; seed++) {
          const q = activity.generateQuestion(tier, seed);
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const p = q["payload"] as QuarterPayload;
          const right = seed % 2 === 0;
          const onAnswer = vi.fn();
          const { unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const click = (name: string) => user.click(screen.getByRole("button", { name: new RegExp(`^(🔄 )?${name}$`) }));
          const lay = async (which: 0 | 1) => {
            const want = ANGLES[p.target ?? "none"][which];
            let angle = p.start[which].angle;
            while (angle !== want) {
              await click(words.turn);
              angle = p.angles[(p.angles.indexOf(angle) + 1) % p.angles.length]!;
            }
            const { at } = p.start[which];
            for (let i = 0; i < Math.abs(at); i++) await click(at > 0 ? words.back : words.on);
            await click(words.fold);
          };
          await lay(0);
          await click(words.redo);
          await lay(0);
          await lay(1);
          await click(words.open);
          await click(words.ready);
          expect(onAnswer).not.toHaveBeenCalled();
          await click(right ? words.quarter : words.half);
          await click(`${words.part} 1`);
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct).toBe(right);
          unmount();
        }
      }
    }
  });
});
