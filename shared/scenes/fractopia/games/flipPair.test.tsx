import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/fraction-card-match/index.js";
import { judgePair, type FlipPairPayload } from "../../../fractopia-games/flipPair.js";

const WORDS = {
  en: { picture: "Picture", fraction: "Fraction", yes: "They match", no: "No match", top: "Top number", bottom: "Bottom number" },
  fr: { picture: "Image", fraction: "Fraction", yes: "Elles vont ensemble", no: "Elles sont différentes", top: "Nombre du haut", bottom: "Nombre du bas" },
} as const;

const card = (name: string, i: number) => screen.getByRole("button", { name: new RegExp(`^${name} ${i + 1}($|,)`) });

describe("Flip and Pair plays inside the scene", { timeout: 120_000 }, () => {
  it("calls a different couple, pairs every card and writes the last fraction", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3]) {
          const q = activity.generateQuestion(tier, seed);
          const p = q["payload"] as unknown as FlipPairPayload;
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);

          const other = p.pics.findIndex((pic) => judgePair(pic, p.cards[0]!, false) === "right");
          await user.click(card(words.picture, other));
          await user.click(card(words.fraction, 0));
          await user.click(screen.getByRole("button", { name: words.no }));

          const used = new Set<number>();
          for (const [c, d] of p.cards.entries()) {
            const i = p.pics.findIndex((pic, j) => !used.has(j) && judgePair(pic, d, true) === "right");
            used.add(i);
            await user.click(card(words.picture, i));
            await user.click(card(words.fraction, c));
            await user.click(screen.getByRole("button", { name: words.yes }));
          }
          const [top, bottom] = q.correctId!.split("/");
          await user.click(screen.getByRole("button", { name: `${words.top} ${top}` }));
          await user.click(screen.getByRole("button", { name: `${words.bottom} ${bottom}` }));
          await user.click(container.querySelector<HTMLButtonElement>(".fg-go")!);
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct, `${lang} ${tier}/${seed}`).toBe(true);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
        }
      }
    }
  });

  it("ends the question on a wrong call", async () => {
    const user = userEvent.setup({ delay: null });
    const q = activity.generateQuestion(2, 1);
    const p = q["payload"] as unknown as FlipPairPayload;
    const shown = activity.toPresentation!(q, "en");
    if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
    const onAnswer = vi.fn();
    render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
    const i = p.pics.findIndex((pic) => judgePair(pic, p.cards[0]!, true) !== "right");
    await user.click(card("Picture", i));
    await user.click(card("Fraction", 0));
    await user.click(screen.getByRole("button", { name: "They match" }));
    expect(onAnswer).toHaveBeenCalledWith(judgePair(p.pics[i]!, p.cards[0]!, true));
  });
});
