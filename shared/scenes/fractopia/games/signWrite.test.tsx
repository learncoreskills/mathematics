import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/syllabus-g2-reads-writes-fractions-and-matches-pictures/index.js";

const WORDS = {
  en: { top: "Top number", bottom: "Bottom number", tile: "Tile", hang: "Hang the sign", say: ["one half", "one third", "one quarter"] },
  fr: { top: "Nombre du haut", bottom: "Nombre du bas", tile: "Jeton", hang: "Accroche la pancarte", say: ["un demi", "un tiers", "un quart"] },
} as const;

const show = (tier: number, seed: number, lang: "en" | "fr") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
  const onAnswer = vi.fn();
  const view = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
  return { q, onAnswer, ...view };
};

describe("Write the Sign plays inside the scene", { timeout: 120_000 }, () => {
  it("builds the sign from tiles, picks the words and hangs it", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3]) {
          const { q, onAnswer, container, unmount } = show(tier, seed, lang);
          const d = Number(q.correctId!.slice(2));
          await user.click(screen.getByRole("button", { name: `${words.tile} 1` }));
          await user.click(screen.getByRole("button", { name: `${words.tile} ${d}` }));
          await user.click(screen.getByRole("button", { name: words.say[d - 2]! }));
          await user.click(screen.getByRole("button", { name: words.hang }));
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct, `${lang} ${tier}/${seed}`).toBe(true);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
        }
      }
    }
  });

  it("lets a box be changed, and reports a right sign read with the wrong words", async () => {
    const user = userEvent.setup({ delay: null });
    const { q, onAnswer } = show(1, 1, "en");
    const d = Number(q.correctId!.slice(2));
    await user.click(screen.getByRole("button", { name: "Tile 3" }));
    await user.click(screen.getByRole("button", { name: `Tile ${d}` }));
    await user.click(screen.getByRole("button", { name: /^Top number/ }));
    await user.click(screen.getByRole("button", { name: "Tile 1" }));
    await user.click(screen.getByRole("button", { name: WORDS.en.say[d === 2 ? 1 : 0] }));
    await user.click(screen.getByRole("button", { name: "Hang the sign" }));
    expect(onAnswer).toHaveBeenCalledWith("bad-words");
  });
});
