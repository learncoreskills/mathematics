import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/fraction-pizza-orders/index.js";

const WORDS = {
  en: { plate: "Plate", space: "Space", on: "has a slice", serve: "Serve the pizza", names: ["one quarter", "two quarters", "three quarters"] },
  fr: { plate: "Assiette", space: "Place", on: "avec une part", serve: "Sers la pizza", names: ["un quart", "deux quarts", "trois quarts"] },
} as const;

const show = (tier: number, seed: number, lang: "en" | "fr") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
  const onAnswer = vi.fn();
  const view = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
  return { q, onAnswer, ...view };
};

describe("Slice It Right plays inside the scene", { timeout: 120_000 }, () => {
  it("picks the plate, fixes the slices, names the pizza and serves it", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3, 4]) {
          const { q, onAnswer, container, unmount } = show(tier, seed, lang);
          const want = Number(q.correctId!.split(":")[1]);
          const plates = (q["payload"] as { plates: { id: string }[] }).plates;
          if (plates.length > 1) {
            const at = plates.findIndex((p) => p.id === "four") + 1;
            await user.click(screen.getByRole("button", { name: new RegExp(`^${words.plate} ${at}:`) }));
          }
          const spaces = () => screen.getAllByRole("button", { name: new RegExp(`^${words.space} \\d`) });
          for (let i = 0; i < 4; i++) {
            const space = spaces()[i]!;
            if (space.getAttribute("aria-label")!.endsWith(words.on) !== i < want) await user.click(space);
          }
          if (tier === 3) await user.click(screen.getByRole("button", { name: words.names[want - 1]! }));
          await user.click(screen.getByRole("button", { name: words.serve }));
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct, `${lang} ${tier}/${seed}`).toBe(true);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
        }
      }
    }
  });

  it("takes a slice back off with the keyboard", async () => {
    const user = userEvent.setup({ delay: null });
    const { onAnswer, q } = show(1, 1, "en");
    const first = screen.getByRole("button", { name: /^Space 1,/ });
    const before = first.getAttribute("aria-label");
    first.focus();
    await user.keyboard("{Enter}");
    expect(first.getAttribute("aria-label")).not.toBe(before);
    await user.keyboard(" ");
    expect(first.getAttribute("aria-label")).toBe(before);
    await user.click(screen.getByRole("button", { name: "Serve the pizza" }));
    expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct).toBe(false);
  });
});
